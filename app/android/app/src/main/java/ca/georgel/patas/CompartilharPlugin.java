package ca.georgel.patas;

import android.content.ClipData;
import android.content.Intent;
import android.net.Uri;
import android.util.Base64;
import androidx.core.content.FileProvider;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileOutputStream;

/** Abre o menu Compartilhar do Android com um texto e uma imagem PNG: dentro do aplicativo, navigator.share não existe. */
@CapacitorPlugin(name = "Compartilhar")
public class CompartilharPlugin extends Plugin {

    @PluginMethod
    public void enviar(PluginCall call) {
        String texto = call.getString("texto"), imagem = call.getString("imagem");
        if (texto == null || imagem == null) { call.reject("Faltou o texto ou a imagem"); return; }
        try {
            File arquivo = new File(getContext().getCacheDir(), "patas-em-fuga.png");
            try (FileOutputStream saida = new FileOutputStream(arquivo)) { saida.write(Base64.decode(imagem, Base64.DEFAULT)); }
            Uri uri = FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".fileprovider", arquivo);
            Intent envio = new Intent(Intent.ACTION_SEND).setType("image/png")
                .putExtra(Intent.EXTRA_STREAM, uri).putExtra(Intent.EXTRA_TEXT, texto).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            envio.setClipData(ClipData.newRawUri("", uri)); // leva a permissão de leitura até a prévia do menu
            getActivity().startActivity(Intent.createChooser(envio, null));
            call.resolve();
        } catch (Exception e) {
            call.reject("Não deu para compartilhar", e);
        }
    }
}
