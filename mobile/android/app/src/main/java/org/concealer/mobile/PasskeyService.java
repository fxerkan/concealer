package org.concealer.mobile;

import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import android.os.CancellationSignal;
import android.os.OutcomeReceiver;

import androidx.annotation.NonNull;
import androidx.annotation.RequiresApi;
import androidx.credentials.exceptions.ClearCredentialException;
import androidx.credentials.exceptions.CreateCredentialException;
import androidx.credentials.exceptions.GetCredentialException;
import androidx.credentials.provider.BeginCreateCredentialRequest;
import androidx.credentials.provider.BeginCreateCredentialResponse;
import androidx.credentials.provider.BeginCreatePublicKeyCredentialRequest;
import androidx.credentials.provider.BeginGetCredentialOption;
import androidx.credentials.provider.BeginGetCredentialRequest;
import androidx.credentials.provider.BeginGetCredentialResponse;
import androidx.credentials.provider.BeginGetPublicKeyCredentialOption;
import androidx.credentials.provider.CreateEntry;
import androidx.credentials.provider.CredentialProviderService;
import androidx.credentials.provider.ProviderClearCredentialStateRequest;
import androidx.credentials.provider.PublicKeyCredentialEntry;

import org.json.JSONObject;

import java.util.HashSet;
import java.util.Set;

/**
 * Passkey provider (Credential Manager, Android 14+). Like the autofill service it holds no vault data:
 * it offers an entry for sites the app said have a concealer passkey (rp ids only), and "Save in concealer"
 * for new ones. Both open AutofillActivity, where the owner unlocks and the web view signs.
 */
@RequiresApi(api = Build.VERSION_CODES.UPSIDE_DOWN_CAKE)
public class PasskeyService extends CredentialProviderService {
    static Set<String> rps(Context c) {
        return new HashSet<>(c.getSharedPreferences("passkeys", MODE_PRIVATE).getStringSet("rps", new HashSet<>()));
    }
    static void setRps(Context c, Set<String> s) { c.getSharedPreferences("passkeys", MODE_PRIVATE).edit().putStringSet("rps", s).apply(); }

    private PendingIntent open(String mode) {
        Intent i = new Intent(this, AutofillActivity.class).putExtra("mode", mode);
        // MUTABLE: the framework adds the request to the intent when it launches it
        return PendingIntent.getActivity(this, (int) System.nanoTime(), i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_MUTABLE);
    }

    @Override
    public void onBeginGetCredentialRequest(@NonNull BeginGetCredentialRequest request, @NonNull CancellationSignal cancel,
                                            @NonNull OutcomeReceiver<BeginGetCredentialResponse, GetCredentialException> cb) {
        Set<String> known = rps(this);
        BeginGetCredentialResponse.Builder b = new BeginGetCredentialResponse.Builder();
        for (BeginGetCredentialOption o : request.getBeginGetCredentialOptions()) {
            if (!(o instanceof BeginGetPublicKeyCredentialOption)) continue;
            String rp;
            try { rp = new JSONObject(((BeginGetPublicKeyCredentialOption) o).getRequestJson()).optString("rpId"); }
            catch (Exception e) { continue; }
            if (!known.contains(rp)) continue;
            b.addCredentialEntry(new PublicKeyCredentialEntry.Builder(this, "Passkey in concealer", open("pk-get"),
                (BeginGetPublicKeyCredentialOption) o).build());
        }
        cb.onResult(b.build());
    }

    @Override
    public void onBeginCreateCredentialRequest(@NonNull BeginCreateCredentialRequest request, @NonNull CancellationSignal cancel,
                                               @NonNull OutcomeReceiver<BeginCreateCredentialResponse, CreateCredentialException> cb) {
        BeginCreateCredentialResponse.Builder b = new BeginCreateCredentialResponse.Builder();
        if (request instanceof BeginCreatePublicKeyCredentialRequest)
            b.addCreateEntry(new CreateEntry.Builder("concealer", open("pk-create")).build());
        cb.onResult(b.build());
    }

    @Override
    public void onClearCredentialStateRequest(@NonNull ProviderClearCredentialStateRequest request, @NonNull CancellationSignal cancel,
                                              @NonNull OutcomeReceiver<Void, ClearCredentialException> cb) { cb.onResult(null); }
}
