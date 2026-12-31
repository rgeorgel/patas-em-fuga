# Patas em Fuga no Android

O aplicativo é o mesmo jogo da raiz do repositório dentro do [Capacitor](https://capacitorjs.com). `preparar.js` copia os arquivos para `www/`; não edite nada lá.
Textos e respostas para a Play Console: [loja/ficha.md](loja/ficha.md).

## Preparar a máquina

JDK 21 e o Android SDK 37. O [Android Studio](https://developer.android.com/studio) traz os dois. Sem ele, no Mac, `brew install openjdk@21` e `brew install --cask android-commandlinetools`, e antes de compilar, em cada terminal:

```bash
export JAVA_HOME=/opt/homebrew/opt/openjdk@21/libexec/openjdk.jdk/Contents/Home ANDROID_HOME=$HOME/Library/Android/sdk
```

Na primeira vez:

```bash
npm install
```

## Testar no celular ou no emulador

```bash
npm run sincronizar
```

```bash
npx cap run android
```

O emulador `patas` abre com `$ANDROID_HOME/emulator/emulator -avd patas`. O ranking e as contas usam a API que está no ar: ela precisa estar atualizada com este código.

Rode `npm run sincronizar` de novo sempre que o jogo mudar.

## Gerar a versão da loja

1. Crie a chave de assinatura, **uma vez só**. Guarde o arquivo e a senha fora deste computador também:

   ```bash
   keytool -genkeypair -v -keystore android/patas.jks -alias patas -keyalg RSA -keysize 4096 -validity 10000
   ```

2. Crie `android/chave.properties` (o git ignora os dois arquivos):

   ```
   arquivo=patas.jks
   apelido=patas
   senha=a senha que você escolheu
   ```

3. Aumente `versionCode` em `android/app/build.gradle` a cada envio, e gere o arquivo:

   ```bash
   npm run sincronizar && cd android && ./gradlew bundleRelease
   ```

   O resultado é `android/app/build/outputs/bundle/release/app-release.aab`.

O identificador `ca.georgel.patas` não pode mudar depois do primeiro envio. Para trocar antes disso: `capacitor.config.json`, `android/app/build.gradle`, `strings.xml`, a pasta de `MainActivity.java` e `Google:Pacote` no servidor.

## Ligar as compras

O jogo só mostra os pacotes quando a Play Store devolve os preços. O servidor confere cada compra com o Google antes de liberar.

1. Na Play Console, configure o perfil de pagamentos e envie um `.aab` para o teste interno: sem isso não dá para criar produtos.
2. Em Monetizar > Produtos únicos, crie e ative os quatro, com estes ids. Os preços são sugestão:

   | id | Nome | Preço |
   |---|---|---|
   | `apoiador` | Apoiador | R$ 14,90 |
   | `pacote_estelar` | Pacote Estelar | R$ 9,90 |
   | `pacote_terror` | Pacote Terror | R$ 9,90 |
   | `pacote_guarda_roupa` | Guarda-roupa | R$ 9,90 |

3. No Google Cloud, crie um projeto, ative a **Google Play Android Developer API**, crie uma conta de serviço e baixe a chave dela em JSON.
4. Na Play Console, em Usuários e permissões, convide o email da conta de serviço com as permissões de ver dados financeiros e gerenciar pedidos. Pode levar até um dia para valer.
5. No Coolify, ponha em `GOOGLE_CONTA` o resultado deste comando e faça o redeploy. É um segredo: não mande a ninguém nem ponha no git.

   ```bash
   base64 -i conta.json | pbcopy
   ```

6. Em Configurações > Teste de licença, ponha seu email para comprar sem pagar. Teste comprar, desinstalar e instalar de novo, e reembolsar.

Limites de hoje:
- Um reembolso tira o pacote do aparelho na próxima vez que o jogo abre com internet, mas não de outros aparelhos que usam a mesma conta do jogo. Para tirar: `delete from compras where conta = (select id from contas where chave = 'fulano') and produto = 'apoiador';`
- No site não dá para comprar, mas quem comprou no Android e tem conta usa os pacotes lá também.

Pacote novo: `js/compras.js`, `Produtos` em `servidor/Regras.cs` e a Play Console, com o mesmo id.
