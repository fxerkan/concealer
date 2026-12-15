package org.concealer.mobile;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import android.util.Base64;
import android.service.autofill.Dataset;
import android.view.autofill.AutofillId;
import android.view.autofill.AutofillManager;
import android.view.autofill.AutofillValue;

import androidx.annotation.ChecksSdkIntAtLeast;
import androidx.annotation.RequiresApi;
import androidx.credentials.CreatePublicKeyCredentialRequest;
import androidx.credentials.CreatePublicKeyCredentialResponse;
import androidx.credentials.CredentialOption;
import androidx.credentials.GetCredentialResponse;
import androidx.credentials.GetPublicKeyCredentialOption;
import androidx.credentials.PublicKeyCredential;
import androidx.credentials.exceptions.CreateCredentialUnknownException;
import androidx.credentials.exceptions.GetCredentialUnknownException;
import androidx.credentials.provider.CallingAppInfo;
import androidx.credentials.provider.PendingIntentHandler;
import androidx.credentials.provider.ProviderCreateCredentialRequest;
import androidx.credentials.provider.ProviderGetCredentialRequest;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.HashSet;
import java.util.Set;

/** JS side of the autofill service: status/enable from Settings, and fill/save hand-off in AutofillActivity. */
@CapacitorPlugin(name = "ConcealerAutofill")
public class AutofillPlugin extends Plugin {
    @ChecksSdkIntAtLeast(api = Build.VERSION_CODES.O)
    private static boolean supported() { return Build.VERSION.SDK_INT >= Build.VERSION_CODES.O; }

    @PluginMethod
    public void status(PluginCall call) {
        JSObject r = new JSObject();
        r.put("supported", supported());
        if (supported()) {
            AutofillManager m = getContext().getSystemService(AutofillManager.class);
            r.put("enabled", m != null && m.hasEnabledAutofillServices());
        } else r.put("enabled", false);
        call.resolve(r);
    }

    @PluginMethod
    public void enable(PluginCall call) {
        if (!supported()) { call.reject("Autofill needs Android 8 or newer", "unsupported"); return; }
        Intent i = new Intent(Settings.ACTION_REQUEST_SET_AUTOFILL_SERVICE, Uri.parse("package:" + getContext().getPackageName()));
        try { getActivity().startActivity(i); }
        catch (Exception e) { getActivity().startActivity(new Intent(Settings.ACTION_SETTINGS)); }
        call.resolve();
    }

    @PluginMethod
    public void context(PluginCall call) {
        JSObject r = new JSObject();
        Activity a = getActivity();
        String mode = a instanceof AutofillActivity ? a.getIntent().getStringExtra("mode") : null;
        r.put("mode", mode == null ? "" : mode);
        if ("fill".equals(mode)) {
            r.put("domain", nz(a.getIntent().getStringExtra("domain")));
            r.put("pkg", nz(a.getIntent().getStringExtra("pkg")));
        } else if ("save".equals(mode)) {
            String[] s = supported() ? ConcealerAutofillService.takeSave() : null;
            if (s == null) { r.put("mode", ""); a.finish(); }
            else { r.put("domain", s[0]); r.put("pkg", s[1]); r.put("username", s[2]); r.put("password", s[3]); }
        } else if (mode != null && mode.startsWith("pk-") && Build.VERSION.SDK_INT >= 34) {
            try { pkContext(a.getIntent(), mode, r); }
            catch (Exception e) { r.put("mode", ""); a.finish(); }
        }
        call.resolve(r);
    }

    // ---- passkeys (PasskeyService → AutofillActivity): hand the request to the web view, relay its answer ----
    private static String b64u(byte[] b) { return Base64.encodeToString(b, Base64.URL_SAFE | Base64.NO_PADDING | Base64.NO_WRAP); }

    private static JSArray ids(JSONArray creds) {
        JSArray out = new JSArray();
        if (creds != null) for (int i = 0; i < creds.length(); i++) { JSONObject c = creds.optJSONObject(i); if (c != null) out.put(c.optString("id")); }
        return out;
    }

    // Browsers on Google's privileged list pass the page's origin + their own clientDataHash; any other
    // app gets its signing-cert origin and we build clientDataJSON (the site checks that origin).
    @RequiresApi(api = 34)
    private void caller(CallingAppInfo info, byte[] hash, JSObject r) throws Exception {
        String origin = null;
        try (InputStream in = getContext().getResources().openRawResource(R.raw.privileged_browsers)) {
            origin = info.getOrigin(new String(in.readAllBytes(), StandardCharsets.UTF_8));
        } catch (Exception ignored) {}
        if (origin != null) {
            r.put("origin", origin.replaceAll("/$", ""));
            if (hash != null) r.put("clientDataHash", b64u(hash));
        } else {
            byte[] cert = info.getSigningInfo().getApkContentsSigners()[0].toByteArray();
            r.put("origin", "android:apk-key-hash:" + b64u(MessageDigest.getInstance("SHA-256").digest(cert)));
        }
        r.put("pkg", info.getPackageName());
    }

    @RequiresApi(api = 34)
    private void pkContext(Intent in, String mode, JSObject r) throws Exception {
        if ("pk-get".equals(mode)) {
            ProviderGetCredentialRequest req = PendingIntentHandler.retrieveProviderGetCredentialRequest(in);
            GetPublicKeyCredentialOption o = null;
            for (CredentialOption c : req.getCredentialOptions()) if (c instanceof GetPublicKeyCredentialOption) { o = (GetPublicKeyCredentialOption) c; break; }
            JSONObject j = new JSONObject(o.getRequestJson());
            r.put("rp", j.optString("rpId")); r.put("challenge", j.optString("challenge"));
            r.put("allow", ids(j.optJSONArray("allowCredentials")));
            caller(req.getCallingAppInfo(), o.getClientDataHash(), r);
        } else {
            ProviderCreateCredentialRequest req = PendingIntentHandler.retrieveProviderCreateCredentialRequest(in);
            CreatePublicKeyCredentialRequest c = (CreatePublicKeyCredentialRequest) req.getCallingRequest();
            JSONObject j = new JSONObject(c.getRequestJson()), u = j.optJSONObject("user"), rp = j.optJSONObject("rp");
            caller(req.getCallingAppInfo(), c.getClientDataHash(), r);
            String id = rp != null ? rp.optString("id") : "";
            if (id.isEmpty() && r.getString("origin", "").startsWith("http")) id = Uri.parse(r.getString("origin")).getHost();
            r.put("rp", id); r.put("challenge", j.optString("challenge"));
            r.put("exclude", ids(j.optJSONArray("excludeCredentials")));
            JSObject user = new JSObject();
            if (u != null) { user.put("id", u.optString("id")); user.put("name", u.optString("name")); user.put("displayName", u.optString("displayName")); }
            r.put("user", user);
        }
    }

    @PluginMethod
    public void pkDone(PluginCall call) {
        Activity a = getActivity();
        if (Build.VERSION.SDK_INT < 34 || !(a instanceof AutofillActivity)) { call.reject("not in a passkey request", "failed"); return; }
        String err = call.getString("error"), json = call.getString("json");
        Intent res = new Intent();
        try {
            if ("create".equals(call.getString("op"))) {
                if (err != null) PendingIntentHandler.setCreateCredentialException(res, new CreateCredentialUnknownException(err));
                else {
                    PendingIntentHandler.setCreateCredentialResponse(res, new CreatePublicKeyCredentialResponse(json));
                    Set<String> s = PasskeyService.rps(getContext()); s.add(call.getString("rp", "")); PasskeyService.setRps(getContext(), s);
                }
            } else {
                if (err != null) PendingIntentHandler.setGetCredentialException(res, new GetCredentialUnknownException(err));
                else PendingIntentHandler.setGetCredentialResponse(res, new GetCredentialResponse(new PublicKeyCredential(json)));
            }
        } catch (Exception e) { call.reject(e.getMessage(), "failed"); return; }
        a.setResult(Activity.RESULT_OK, res);
        call.resolve();
        a.finish();
    }

    // rp ids that have a concealer passkey (no names, no keys), so PasskeyService only answers for those
    @PluginMethod
    public void identities(PluginCall call) {
        Set<String> s = new HashSet<>();
        try {
            JSArray l = call.getArray("list");
            for (int i = 0; i < l.length(); i++) s.add(l.getJSONObject(i).optString("rp"));
        } catch (Exception ignored) {}
        if (Build.VERSION.SDK_INT >= 34) PasskeyService.setRps(getContext(), s);
        call.resolve();
    }

    @PluginMethod
    public void fill(PluginCall call) {
        Activity a = getActivity();
        if (!supported() || !(a instanceof AutofillActivity)) { call.reject("not in autofill", "failed"); return; }
        Intent in = a.getIntent();
        AutofillId u = in.getParcelableExtra("user"), p = in.getParcelableExtra("pass");
        String un = call.getString("username", ""), pw = call.getString("password", "");
        Dataset.Builder b = new Dataset.Builder(ConcealerAutofillService.item(getContext(), "concealer"));
        boolean any = false;
        if (u != null && !un.isEmpty()) { b.setValue(u, AutofillValue.forText(un)); any = true; }
        if (p != null && !pw.isEmpty()) { b.setValue(p, AutofillValue.forText(pw)); any = true; }
        if (!any) { call.reject("nothing to fill", "failed"); return; }
        a.setResult(Activity.RESULT_OK, new Intent().putExtra(AutofillManager.EXTRA_AUTHENTICATION_RESULT, b.build()));
        call.resolve();
        a.finish();
    }

    @PluginMethod
    public void done(PluginCall call) { call.resolve(); getActivity().finish(); }

    private static String nz(String s) { return s == null ? "" : s; }
}
