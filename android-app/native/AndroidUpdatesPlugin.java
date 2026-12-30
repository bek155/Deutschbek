package uz.deutschbek.app;
import android.content.Context;
import android.content.SharedPreferences;
import android.net.ConnectivityManager;
import android.net.NetworkCapabilities;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.JSObject;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.concurrent.Executors;
import java.util.concurrent.ExecutorService;
@CapacitorPlugin(name="DeutschbekUpdates")
public class AndroidUpdatesPlugin extends Plugin {
  private final ExecutorService executor=Executors.newSingleThreadExecutor();
  private boolean checking=false;
  private long last=0;
  private SharedPreferences config(){return getContext().getSharedPreferences("db-update-policy",Context.MODE_PRIVATE);}
  @PluginMethod public void policy(PluginCall call){
    String value=call.getString("value");
    if(value!=null){if(!value.equals("wifi")&&!value.equals("any")){call.reject("Invalid policy");return;}config().edit().putString("mode",value).apply();}
    JSObject o=new JSObject();o.put("value",config().getString("mode","wifi"));call.resolve(o);
  }
  private boolean allowed(){
    ConnectivityManager c=(ConnectivityManager)getContext().getSystemService(Context.CONNECTIVITY_SERVICE);
    NetworkCapabilities n=c.getNetworkCapabilities(c.getActiveNetwork());
    return n!=null&&n.hasCapability(NetworkCapabilities.NET_CAPABILITY_VALIDATED)&&
      ("any".equals(config().getString("mode","wifi"))||n.hasTransport(NetworkCapabilities.TRANSPORT_WIFI));
  }
  @PluginMethod public synchronized void check(PluginCall call){
    if(checking||System.currentTimeMillis()-last<60000){JSObject o=new JSObject();o.put("status","waiting");call.resolve(o);return;}
    if(!allowed()){JSObject o=new JSObject();o.put("status","wifi");call.resolve(o);return;}
    checking=true;last=System.currentTimeMillis();
    executor.execute(()->{
      try{
        Context c=getContext();int bundled=c.getPackageManager().getPackageInfo(c.getPackageName(),0).versionCode;
        WebUpdates updater=new WebUpdates(c,bundled);WebUpdates.Release release=updater.check();
        int before=updater.version(); if(release.version>before)updater.install(release);
        if(updater.hasActive()){
          // Set only the next start path; preserve current lesson and account storage.
          c.getSharedPreferences("CapWebViewSettings",Context.MODE_PRIVATE).edit().putString("serverBasePath",updater.activePath()).commit();
        }
        JSObject o=new JSObject();o.put("status",updater.version()>before?"ready":"current");o.put("version",updater.version());call.resolve(o);
      }catch(Exception e){call.reject(e.getMessage()==null?"Yangilanish xatosi":e.getMessage());}
      finally{synchronized(this){checking=false;}}
    });
  }
}
