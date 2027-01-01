package org.concealer.mobile;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.play.core.appupdate.AppUpdateManagerFactory;
import com.google.android.play.core.install.model.UpdateAvailability;

/**
 * New-version window: asks the Google Play app on the phone whether a newer build is available.
 * Play gives a version code, no name and no notes. Installs from outside Play fail here and stay quiet.
 */
@CapacitorPlugin(name = "ConcealerUpdate")
public class UpdatePlugin extends Plugin {
    @PluginMethod
    public void check(PluginCall call) {
        AppUpdateManagerFactory.create(getContext()).getAppUpdateInfo()
            .addOnSuccessListener(i -> {
                JSObject r = new JSObject();
                if (i.updateAvailability() == UpdateAvailability.UPDATE_AVAILABLE) r.put("id", String.valueOf(i.availableVersionCode()));
                call.resolve(r);
            })
            .addOnFailureListener(e -> call.reject(String.valueOf(e.getMessage()), "failed"));
    }
}
