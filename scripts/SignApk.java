import com.android.apksig.ApkSigner;
import com.android.apksig.ApkVerifier;
import java.io.*;
import java.security.*;
import java.security.cert.X509Certificate;
import java.util.*;

// Adapted from d0ngkyu/planner/scripts/SignApk.java; separate workout key only.
class SignApk {
    public static void main(String[] args) throws Exception {
        char[] password = Objects.requireNonNull(System.getenv("WORKOUT_KEY_PASSWORD")).toCharArray();
        try {
            KeyStore store = KeyStore.getInstance("PKCS12");
            try (var input = new FileInputStream(args[0])) { store.load(input, password); }
            var key = (PrivateKey) store.getKey("workout", password);
            var certificate = (X509Certificate) store.getCertificate("workout");
            var signer = new ApkSigner.SignerConfig.Builder("workout", key, List.of(certificate)).build();
            new ApkSigner.Builder(List.of(signer)).setInputApk(new File(args[1])).setOutputApk(new File(args[2]))
                .setMinSdkVersion(24).setV1SigningEnabled(true).setV2SigningEnabled(true).setV3SigningEnabled(true)
                .setV4SigningEnabled(false).build().sign();
            var verification = new ApkVerifier.Builder(new File(args[2])).build().verify();
            if (!verification.isVerified() || !verification.isVerifiedUsingV2Scheme() || !verification.isVerifiedUsingV3Scheme())
                throw new IllegalStateException("Signature verification failed: " + verification.getErrors());
            String expected = HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(certificate.getEncoded()));
            String actual = HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(verification.getSignerCertificates().get(0).getEncoded()));
            if (!expected.equals(actual)) throw new IllegalStateException("Signer certificate mismatch");
            System.out.println("APK signature verified (v1=" + verification.isVerifiedUsingV1Scheme() + ", v2=true, v3=true)");
            System.out.println("Certificate SHA256: " + actual);
            System.out.println("Warnings: " + verification.getWarnings());
        } finally { Arrays.fill(password, '\0'); }
    }
}
