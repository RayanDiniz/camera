package com.rayandiniz.camera;

import android.Manifest;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.media.MediaScannerConnection;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Base64;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;
import java.util.regex.Pattern;

/**
 * Salva fotos na galeria (Pictures/Camera ZinidTech) e PDFs em Download/Camera ZinidTech.
 * Recebe só JPEG, PNG ou PDF, com nome simples, e nunca lê nada do aparelho.
 */
@CapacitorPlugin(
    name = "Galeria",
    permissions = { @Permission(alias = "armazenamento", strings = { Manifest.permission.WRITE_EXTERNAL_STORAGE }) }
)
public class GaleriaPlugin extends Plugin {

    private static final String PASTA = "Camera ZinidTech";
    private static final Pattern NOME_VALIDO = Pattern.compile("^[A-Za-z0-9 _.-]{1,80}$");
    private static final int MAX_BYTES = 60 * 1024 * 1024;

    @PluginMethod
    public void salvar(PluginCall call) {
        String tipo = call.getString("tipo", "");
        String nome = call.getString("nome", "");
        String dados = call.getString("dados", "");
        if (!tipo.equals("image/jpeg") && !tipo.equals("image/png") && !tipo.equals("application/pdf")) {
            call.reject("Tipo de arquivo não aceito.");
            return;
        }
        if (!NOME_VALIDO.matcher(nome).matches() || nome.startsWith(".")) {
            call.reject("Nome de arquivo inválido.");
            return;
        }
        if (dados.isEmpty() || dados.length() > MAX_BYTES / 3 * 4 + 4) {
            call.reject("Arquivo vazio ou grande demais.");
            return;
        }
        // Até o Android 9, gravar nas pastas públicas pede permissão de armazenamento.
        if (Build.VERSION.SDK_INT < 29 && getPermissionState("armazenamento") != PermissionState.GRANTED) {
            requestPermissionForAlias("armazenamento", call, "depoisDaPermissao");
            return;
        }
        gravar(call);
    }

    @PermissionCallback
    private void depoisDaPermissao(PluginCall call) {
        if (getPermissionState("armazenamento") == PermissionState.GRANTED) gravar(call);
        else call.reject("Sem permissão para salvar no aparelho.");
    }

    private void gravar(PluginCall call) {
        String tipo = call.getString("tipo", "");
        String nome = call.getString("nome", "");
        boolean pdf = tipo.equals("application/pdf");
        byte[] bytes;
        try {
            bytes = Base64.decode(call.getString("dados", ""), Base64.DEFAULT);
        } catch (IllegalArgumentException e) {
            call.reject("Arquivo corrompido.");
            return;
        }
        try {
            String local;
            if (Build.VERSION.SDK_INT >= 29) {
                ContentResolver resolver = getContext().getContentResolver();
                ContentValues valores = new ContentValues();
                valores.put(MediaStore.MediaColumns.DISPLAY_NAME, nome);
                valores.put(MediaStore.MediaColumns.MIME_TYPE, tipo);
                valores.put(
                    MediaStore.MediaColumns.RELATIVE_PATH,
                    (pdf ? Environment.DIRECTORY_DOWNLOADS : Environment.DIRECTORY_PICTURES) + "/" + PASTA
                );
                valores.put(MediaStore.MediaColumns.IS_PENDING, 1);
                Uri colecao = pdf
                    ? MediaStore.Downloads.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY)
                    : MediaStore.Images.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY);
                Uri uri = resolver.insert(colecao, valores);
                if (uri == null) throw new IllegalStateException("sem uri");
                try (OutputStream saida = resolver.openOutputStream(uri)) {
                    if (saida == null) throw new IllegalStateException("sem saída");
                    saida.write(bytes);
                }
                valores.clear();
                valores.put(MediaStore.MediaColumns.IS_PENDING, 0);
                resolver.update(uri, valores, null, null);
                local = (pdf ? "Download/" : "Pictures/") + PASTA;
            } else {
                File pasta = new File(
                    Environment.getExternalStoragePublicDirectory(pdf ? Environment.DIRECTORY_DOWNLOADS : Environment.DIRECTORY_PICTURES),
                    PASTA
                );
                if (!pasta.exists() && !pasta.mkdirs()) throw new IllegalStateException("sem pasta");
                File arquivo = new File(pasta, nome);
                try (FileOutputStream saida = new FileOutputStream(arquivo)) {
                    saida.write(bytes);
                }
                MediaScannerConnection.scanFile(getContext(), new String[] { arquivo.getAbsolutePath() }, new String[] { tipo }, null);
                local = (pdf ? "Download/" : "Pictures/") + PASTA;
            }
            JSObject resposta = new JSObject();
            resposta.put("local", local);
            call.resolve(resposta);
        } catch (Exception e) {
            call.reject("Não deu para salvar no aparelho.");
        }
    }
}
