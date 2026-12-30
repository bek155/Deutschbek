package uz.deutschbek.app;

import android.content.Context;
import android.content.SharedPreferences;
import org.json.JSONObject;
import java.io.*;
import java.net.URL;
import java.security.MessageDigest;
import java.util.HashSet;
import java.util.Set;
import java.util.UUID;
import java.util.zip.ZipEntry;
import java.util.zip.ZipInputStream;
import javax.net.ssl.HttpsURLConnection;

/** Downloads the owner's web-only update, verifies it and atomically activates it.
 * The APK and WebView account storage are never modified. */
final class WebUpdates {
    private static final String BASE = "https://github.com/bek155/Deutschbek/releases/download/android-web-updates/";
    private static final long MAX_DOWNLOAD = 64L * 1024 * 1024;
    private static final long MAX_EXPANDED = 128L * 1024 * 1024;
    private final File root;
    private final Context context;
    private final SharedPreferences prefs;
    private volatile File active;
    private volatile int current;

    static final class Release {
        final int version;
        final long size;
        final String sha;
        Release(JSONObject json) throws Exception {
            if (json.getInt("format") != 1) throw new IOException("Bu yangilanish uchun yangi APK kerak.");
            version = json.getInt("version");
            size = json.getLong("size");
            sha = json.getString("sha256");
            if (version < 1 || size < 1 || size > MAX_DOWNLOAD || !sha.matches("[a-f0-9]{64}"))
                throw new IOException("Yangilanish ma’lumoti noto‘g‘ri.");
        }
    }

    WebUpdates(Context context, int bundledVersion) {
        this.context = context;
        root = new File(context.getFilesDir(), "capacitor-web-updates");
        prefs = context.getSharedPreferences("capacitor-web-updates", Context.MODE_PRIVATE);
        int saved = prefs.getInt("active", 0);
        File selected = new File(root, "v" + saved);
        if (saved > bundledVersion && new File(selected, "index.html").isFile() && new File(selected, "sw.js").isFile()) {
            active = selected;
            current = saved;
        } else current = bundledVersion;
    }
    int version() { return current; }
    boolean hasActive() { return active != null; }
    String activePath() { return active == null ? null : active.getAbsolutePath(); }
    InputStream asset(String path) throws IOException {
        File folder = active;
        if (folder == null) throw new FileNotFoundException();
        File f = safeFile(folder, path);
        return new FileInputStream(f);
    }
    private static File safeFile(File folder, String path) throws IOException {
        if (path.isEmpty() || path.startsWith("/") || path.indexOf('\\') >= 0 || path.indexOf(0) >= 0)
            throw new IOException("Noto‘g‘ri fayl yo‘li.");
        File file = new File(folder, path).getCanonicalFile();
        if (!file.getPath().startsWith(folder.getCanonicalPath() + File.separator))
            throw new IOException("Noto‘g‘ri fayl yo‘li.");
        return file;
    }
    private static boolean allowed(URL url) {
        String h = url.getHost();
        return "https".equals(url.getProtocol()) && url.getUserInfo() == null &&
            (url.getPort() == -1 || url.getPort() == 443) &&
            ("github.com".equals(h) || "release-assets.githubusercontent.com".equals(h) ||
             "objects.githubusercontent.com".equals(h) || "github-releases.githubusercontent.com".equals(h));
    }
    private static HttpsURLConnection connect(String location) throws IOException {
        URL url = new URL(location);
        for (int i = 0; i < 6; i++) {
            if (!allowed(url)) throw new IOException("Yangilanish manzili tasdiqlanmadi.");
            HttpsURLConnection c = (HttpsURLConnection)url.openConnection();
            c.setInstanceFollowRedirects(false);
            c.setConnectTimeout(15000);
            c.setReadTimeout(30000);
            c.setUseCaches(false);
            c.setRequestProperty("Accept-Encoding", "identity");
            c.setRequestProperty("User-Agent", "Deutschbek-Android-Updater/1");
            int status;
            try { status = c.getResponseCode(); }
            catch (IOException e) { c.disconnect(); throw e; }
            if (status == 200) return c;
            String next = c.getHeaderField("Location");
            c.disconnect();
            if (status >= 300 && status < 400 && next != null) {
                url = new URL(url, next);
                continue;
            }
            throw new IOException("Yangilanish serveri javob bermadi (" + status + ").");
        }
        throw new IOException("Yangilanish manzili juda ko‘p o‘zgardi.");
    }
    private static byte[] readLimited(InputStream input, long limit) throws IOException {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        byte[] b = new byte[8192];
        int n;
        while ((n = input.read(b)) != -1) {
            if ((long)out.size() + n > limit) throw new IOException("Fayl hajmi chegaradan oshdi.");
            out.write(b, 0, n);
        }
        return out.toByteArray();
    }
    Release check() throws Exception {
        HttpsURLConnection c = connect(BASE + "web-version.json");
        try (InputStream in = c.getInputStream()) {
            return new Release(new JSONObject(new String(readLimited(in, 16384), java.nio.charset.StandardCharsets.UTF_8)));
        } finally { c.disconnect(); }
    }
    synchronized void install(Release release) throws Exception {
        if (release.version <= current) return;
        if (!root.isDirectory() && !root.mkdirs()) throw new IOException("Xotiraga yozib bo‘lmadi.");
        File stage = new File(root, "stage-" + UUID.randomUUID());
        File zip = new File(root, "download-" + UUID.randomUUID());
        File target = new File(root, "v" + release.version);
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            HttpsURLConnection c = connect(BASE + "Deutschbek-web-" + release.version + ".zip");
            long downloaded = 0;
            try (InputStream in = c.getInputStream(); FileOutputStream out = new FileOutputStream(zip)) {
                byte[] b = new byte[32768];
                int n;
                while ((n = in.read(b)) != -1) {
                    downloaded += n;
                    if (downloaded > release.size || downloaded > MAX_DOWNLOAD) throw new IOException("Yangilanish hajmi noto‘g‘ri.");
                    digest.update(b, 0, n);
                    out.write(b, 0, n);
                }
                out.getFD().sync();
            } finally { c.disconnect(); }
            StringBuilder hash = new StringBuilder();
            for (byte x : digest.digest()) hash.append(String.format(java.util.Locale.ROOT, "%02x", x & 0xff));
            if (downloaded != release.size || !hash.toString().equals(release.sha))
                throw new IOException("Yangilanish to‘liq yuklanmadi yoki buzilgan.");
            if (!stage.mkdir()) throw new IOException("Xotiraga yozib bo‘lmadi.");
            unpack(zip, stage);
            verify(stage, release.version);
            adaptForCapacitor(stage);
            // Never switch to a partial bundle; an orphan from an interrupted run may be replaced.
            if (target.exists()) remove(target);
            if (!stage.renameTo(target)) throw new IOException("Yangilanishni saqlab bo‘lmadi.");
            if (!prefs.edit().putInt("active", release.version).commit()) {
                remove(target);
                throw new IOException("Yangilanishni faollashtirib bo‘lmadi.");
            }
            File previous = active;
            active = target;
            current = release.version;
            // Keep current and one previous complete bundle; never delete the audio or WebView storage.
            File[] dirs = root.listFiles();
            if (dirs != null) for (File dir : dirs) {
                if (dir.getName().matches("v[0-9]+") && !dir.equals(target) && !dir.equals(previous)) remove(dir);
            }
        } finally {
            remove(stage);
            if (zip.exists()) zip.delete();
        }
    }

    private static void unpack(File zip, File stage) throws IOException {
        long total = 0;
        int count = 0;
        Set<String> paths = new HashSet<>();
        try (ZipInputStream input = new ZipInputStream(new BufferedInputStream(new FileInputStream(zip)))) {
            ZipEntry e;
            byte[] buf = new byte[32768];
            while ((e = input.getNextEntry()) != null) {
                if (++count > 5000) throw new IOException("Yangilanishda juda ko‘p fayl bor.");
                String path = e.getName();
                File file = safeFile(stage, path);
                if (!paths.add(file.getPath())) throw new IOException("Takrorlangan fayl.");
                if (e.isDirectory()) {
                    if (!file.isDirectory() && !file.mkdirs()) throw new IOException("Papka yaratilmadi.");
                } else {
                    File parent = file.getParentFile();
                    if (!parent.isDirectory() && !parent.mkdirs()) throw new IOException("Papka yaratilmadi.");
                    try (FileOutputStream out = new FileOutputStream(file)) {
                        int n;
                        while ((n = input.read(buf)) != -1) {
                            total += n;
                            if (total > MAX_EXPANDED) throw new IOException("Yangilanish xotira chegarasidan oshdi.");
                            out.write(buf, 0, n);
                        }
                        out.getFD().sync();
                    }
                }
                input.closeEntry();
            }
        }
    }

    private static void verify(File stage, int version) throws IOException {
        String html, sw;
        try (InputStream in = new FileInputStream(new File(stage, "index.html"))) {
            html = new String(readLimited(in, 16 * 1024 * 1024), java.nio.charset.StandardCharsets.UTF_8);
        }
        try (InputStream in = new FileInputStream(new File(stage, "sw.js"))) {
            sw = new String(readLimited(in, 1024 * 1024), java.nio.charset.StandardCharsets.UTF_8);
        }
        if (!html.contains("var APP_VERSION = " + version + ";") || !html.contains("</html>") ||
            !html.contains("/Deutschbek/__android_update") || !sw.contains("const VERSION = \"" + version + "\";"))
            throw new IOException("Yangilanish versiyasi yoki tarkibi noto‘g‘ri.");
        for (String path : new String[]{"manifest.webmanifest", "icon-192.png", "icon-512.png"})
            if (!new File(stage,path).isFile()) throw new IOException("Yangilanish fayllari yetishmaydi.");
    }
    private static String readText(File f) throws IOException {
        try(InputStream in=new FileInputStream(f)) { return new String(readLimited(in,16L*1024*1024),java.nio.charset.StandardCharsets.UTF_8); }
    }
    private static void writeText(File f,String text) throws IOException {
        try(FileOutputStream out=new FileOutputStream(f)){out.write(text.getBytes(java.nio.charset.StandardCharsets.UTF_8));out.getFD().sync();}
    }
    private void copyAsset(String name,File target) throws IOException {
        String[] children=context.getAssets().list(name);
        if(children!=null && children.length>0){
            if(!target.isDirectory()&&!target.mkdirs())throw new IOException("Asset folder");
            for(String child:children)copyAsset(name+"/"+child,new File(target,child));
        }else{
            File parent=target.getParentFile();
            if(!parent.isDirectory()&&!parent.mkdirs())throw new IOException("Asset parent");
            try(InputStream in=context.getAssets().open(name);FileOutputStream out=new FileOutputStream(target)){
                byte[] data=new byte[32768];int n;while((n=in.read(data))!=-1)out.write(data,0,n);
            }
        }
    }
    private void adaptForCapacitor(File stage) throws Exception {
        File task=new File(stage,"course/task-notifications.js");
        byte[] content=readText(task).getBytes(java.nio.charset.StandardCharsets.UTF_8);
        StringBuilder digest=new StringBuilder();
        for(byte b:MessageDigest.getInstance("SHA-256").digest(content))digest.append(String.format(java.util.Locale.ROOT,"%02x",b&255));
        // A changed notification module needs a new APK adapter; never drop its new functionality.
        if(!digest.toString().equals("42516381c8234fce502fdc35c282eff47c498dd8f620c101ee930dad23f063b7"))throw new IOException("Yangilanish uchun yangi APK kerak.");
        copyAsset("public/course/task-notifications.js",task);
        copyAsset("public/course/audio",new File(stage,"course/audio"));
        copyAsset("public/exam/audio",new File(stage,"exam/audio"));
        File index=new File(stage,"index.html");
        String html=readText(index);
        if(!html.contains("if(window.DeutschbekAutoUpdate){"))throw new IOException("Yangilanish mos emas.");
        boolean firebase=context.getResources().getIdentifier("google_app_id","string",context.getPackageName())!=0;
        int mark=html.indexOf("var APP_VERSION =");
        if(mark<0)throw new IOException("Version missing");
        html=html.substring(0,mark)+"window.DEUTSCHBEK_CAPACITOR=true; window.DEUTSCHBEK_FCM_CONFIGURED="+firebase+";\n"+html.substring(mark);
        html=html
          .replace("if(window.DeutschbekAutoUpdate){","if(!window.DEUTSCHBEK_CAPACITOR && window.DeutschbekAutoUpdate){");
        writeText(index,html);
        File worker=new File(stage,"sw.js");
        String sw=readText(worker);
        String helper="async function dbAndroidAudio(url){try{const response=await fetch(url.href);if(response.ok&&/audio|octet-stream/i.test(response.headers.get('content-type')||''))return response;}catch(e){}return fetch(new URL(url.pathname.replace(/^\\//,''),'https://bek155.github.io/Deutschbek/'));}\n";
        writeText(worker,helper+sw.replace("await fetch(url.href)","await dbAndroidAudio(url)"));
    }
    private static void remove(File file) {
        File[] children = file.listFiles();
        if (children != null) for (File child : children) remove(child);
        file.delete();
    }
}
