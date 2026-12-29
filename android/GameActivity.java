package fr.plouflesbains.berte;
import android.app.Activity;
import android.os.Bundle;
import android.os.Build;
import android.view.*;
import android.webkit.*;
import android.graphics.Color;
import android.hardware.input.InputManager;
import java.io.*;
public final class GameActivity extends Activity implements InputManager.InputDeviceListener {
 private static final String URL="https://appassets.androidplatform.net/index.html";
 private WebView game;
 private boolean resumed;
 // Une fenêtre système peut recouvrir le jeu sans déclencher onPause.
 static final class Visibility {
  static String command(boolean active, boolean focused) {
   return active && focused ? "window.berteWake?.()" : "window.berteSleep?.()";
  }
 }
 private InputManager inputs;
 private void full() {
  View decor = getWindow().getDecorView();
  if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
   WindowInsetsController bars = decor.getWindowInsetsController();
   // Avant le rattachement, onWindowFocusChanged prendra le relais.
   if (bars == null) return;
   bars.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
   bars.hide(WindowInsets.Type.systemBars());
  } else {
   legacyFull(decor);
  }
 }
 @SuppressWarnings("deprecation")
 private static void legacyFull(View decor) {
  decor.setSystemUiVisibility(View.SYSTEM_UI_FLAG_LAYOUT_STABLE
    | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
    | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_FULLSCREEN
    | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY);
 }
 @Override public void onCreate(Bundle b){
  super.onCreate(b);
  getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
  inputs=(InputManager)getSystemService(INPUT_SERVICE);
  game=new WebView(this);
  game.setBackgroundColor(Color.rgb(33,23,53));
  WebSettings w=game.getSettings();
  w.setJavaScriptEnabled(true);w.setDomStorageEnabled(true);
  w.setAllowFileAccess(false);w.setAllowContentAccess(false);
  w.setMediaPlaybackRequiresUserGesture(false);
  w.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
  game.setWebViewClient(new WebViewClient(){
    @Override public void onPageFinished(WebView view, String url) {
     // La page peut terminer son chargement derrière le volet des notifications.
     if (view == game && URL.equals(url)) js(Visibility.command(resumed,hasWindowFocus()));
    }
    @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest q){return !URL.equals(q.getUrl().toString());}
    @Override public WebResourceResponse shouldInterceptRequest(WebView v,WebResourceRequest q){
     if(URL.equals(q.getUrl().toString()))try{
      return new WebResourceResponse("text/html","UTF-8",getAssets().open("index.html",android.content.res.AssetManager.ACCESS_STREAMING));
     }catch(IOException ignored){}
     return new WebResourceResponse("text/plain","UTF-8",new ByteArrayInputStream(new byte[0]));
    }
  });
  setContentView(game);
  full();
  game.requestFocus();game.loadUrl(URL);
 }
 @Override public void onWindowFocusChanged(boolean focused){
  super.onWindowFocusChanged(focused);
  if(focused) full();
  js(Visibility.command(resumed,focused));
 }
 private void js(String s){if(game!=null)game.evaluateJavascript(s,null);}
 @Override public void onPause(){
  inputs.unregisterInputDeviceListener(this);
  resumed=false;js(Visibility.command(false,hasWindowFocus()));game.onPause();super.onPause();
 }
 @Override public void onResume(){
  super.onResume();game.onResume();inputs.registerInputDeviceListener(this,null);
  resumed=true;js(Visibility.command(true,hasWindowFocus()));full();
 }
 @Override public void onDestroy(){game.destroy();game=null;super.onDestroy();}
 @Override public void onBackPressed(){
  game.evaluateJavascript("window.berteBack?.()",new ValueCallback<String>(){ public void onReceiveValue(String value){if(!"true".equals(value))finish();}});
 }
 @Override public void onInputDeviceRemoved(int id){js("window.berteReset?.("+id+")");}
 @Override public void onInputDeviceAdded(int id){}
 @Override public void onInputDeviceChanged(int id){}
 @Override public boolean dispatchKeyEvent(KeyEvent e) {
  int index = PadMapping.button(e.getSource(), e.getKeyCode());
  if (index < 0) return super.dispatchKeyEvent(e);
  boolean down = e.getAction() == KeyEvent.ACTION_DOWN;
  if ((down && e.getRepeatCount() == 0) || e.getAction() == KeyEvent.ACTION_UP)
   js("window.berteKey?.(" + index + "," + down + "," + e.getDeviceId() + ")");
  return true;
 }

 @Override public boolean dispatchGenericMotionEvent(MotionEvent e) {
  if (!e.isFromSource(InputDevice.SOURCE_JOYSTICK))
   return super.dispatchGenericMotionEvent(e);
  if (e.getAction() == MotionEvent.ACTION_CANCEL) {
   onInputDeviceRemoved(e.getDeviceId());
   return true;
  }
  if (e.getAction() != MotionEvent.ACTION_MOVE)
   return super.dispatchGenericMotionEvent(e);
  InputDevice device = e.getDevice();
  // Les capacités déclarées distinguent un stick au repos d'un axe absent.
  int[] axes = device == null ? PadMapping.STANDARD : PadMapping.axes(
    hasAxis(device, MotionEvent.AXIS_Z), hasAxis(device, MotionEvent.AXIS_RZ),
    hasAxis(device, MotionEvent.AXIS_RX), hasAxis(device, MotionEvent.AXIS_RY));
  int count = e.getHistorySize();
  MotionBatch batch = new MotionBatch() {
   @Override float read(int i, int sample) {
    int axis = axes[i];
    float raw = sample == count ? e.getAxisValue(axis) : e.getHistoricalAxisValue(axis, sample);
    if (i < 4 && device != null) {
     InputDevice.MotionRange range = device.getMotionRange(axis, InputDevice.SOURCE_JOYSTICK);
     if (range != null) raw = PadMapping.stick(raw, range.getFlat());
    }
    return raw;
   }
  };
  js(batch.command(e.getDeviceId(), count));
  return true;
 }

 // Android peut regrouper un appui et son relâchement dans un seul MOVE.
 // Garder les transitions de la croix et des gâchettes dans un seul appel JS.
 static abstract class MotionBatch {
  abstract float read(int index, int sample);
  private boolean changed(int h) {
   for (int i = 4; i < PadMapping.STANDARD.length; i++)
    if (PadMapping.band(i, read(i,h)) != PadMapping.band(i, read(i,h+1))) return true;
   return false;
  }
  private int menuBand(int index, int h) {
   float v = PadMapping.value(read(index, h));
   int band = Math.abs(v) > .6f ? 2 : Math.abs(v) > .35f ? 1 : 0;
   return v < 0 ? -band : band;
  }
  private boolean centered(int axis, int h) {
   return Math.abs(PadMapping.value(read(axis,h))) <= .2f &&
       Math.abs(PadMapping.value(read(axis+1,h))) <= .2f;
  }
  private boolean restarts(int axis, int h) {
   return centered(axis,h) && !centered(axis,h+1);
  }
  private boolean sameMenuDirection(int h) {
   int x = menuBand(0,h), y = menuBand(1,h);
   if (x != menuBand(0,h+1) || y != menuBand(1,h+1)) return false;
   // En diagonale, seul stickDirection connaît le sens précédent et
   // sa marge de bascule. Lui transmettre les variations des deux axes.
   return x == 0 || y == 0 ||
       (read(0,h) == read(0,h+1) && read(1,h) == read(1,h+1));
  }
  final String command(int id, int count) {
   StringBuilder b = new StringBuilder();
   for (int h = 0; h <= count; h++) {
    boolean menuOnly = h < count && !changed(h);
    if (menuOnly && sameMenuDirection(h) && !restarts(0,h) && !restarts(2,h)) continue;
    b.append(menuOnly ? "window.berteMenuAxes?.([" : "window.berteAxes?.([");
    for (int i = 0; i < PadMapping.STANDARD.length; i++)
     b.append(PadMapping.value(read(i,h))).append(",");
    b.append("],").append(id).append(");");
   }
   return b.toString();
  }
 }

 private static boolean hasAxis(InputDevice device, int axis) {
  return device.getMotionRange(axis, InputDevice.SOURCE_JOYSTICK) != null;
 }
}

// Les indices correspondent aux boutons et axes lus par bridge.js.
final class PadMapping {
 private static final int[] BUTTONS = {
  KeyEvent.KEYCODE_BUTTON_A, KeyEvent.KEYCODE_BUTTON_B,
  KeyEvent.KEYCODE_BUTTON_X, KeyEvent.KEYCODE_BUTTON_Y,
  KeyEvent.KEYCODE_BUTTON_L1, KeyEvent.KEYCODE_BUTTON_R1,
  KeyEvent.KEYCODE_BUTTON_L2, KeyEvent.KEYCODE_BUTTON_R2,
  KeyEvent.KEYCODE_BUTTON_SELECT, KeyEvent.KEYCODE_BUTTON_START,
  KeyEvent.KEYCODE_BUTTON_THUMBL, KeyEvent.KEYCODE_BUTTON_THUMBR,
  KeyEvent.KEYCODE_DPAD_UP, KeyEvent.KEYCODE_DPAD_DOWN,
  KeyEvent.KEYCODE_DPAD_LEFT, KeyEvent.KEYCODE_DPAD_RIGHT
 };
 static int button(int source, int code) {
  boolean controller = (source & InputDevice.SOURCE_GAMEPAD) == InputDevice.SOURCE_GAMEPAD
    || (source & InputDevice.SOURCE_JOYSTICK) == InputDevice.SOURCE_JOYSTICK;
  if (!controller && (source & InputDevice.SOURCE_DPAD) != InputDevice.SOURCE_DPAD)
   return -1;
  if (code == KeyEvent.KEYCODE_DPAD_CENTER) return 0;
  // Une diagonale matérielle doit arriver comme un seul événement dans la WebView.
  switch (code) {
   case KeyEvent.KEYCODE_DPAD_UP_LEFT: return 18;
   case KeyEvent.KEYCODE_DPAD_DOWN_LEFT: return 19;
   case KeyEvent.KEYCODE_DPAD_UP_RIGHT: return 20;
   case KeyEvent.KEYCODE_DPAD_DOWN_RIGHT: return 21;
  }
  for (int i = controller ? 0 : 12; i < BUTTONS.length; i++)
   if (code == BUTTONS[i]) return i;
  return -1;
 }
 private static int[] layout(int x, int y) {
  return new int[] {MotionEvent.AXIS_X, MotionEvent.AXIS_Y, x, y,
   MotionEvent.AXIS_HAT_X, MotionEvent.AXIS_HAT_Y, MotionEvent.AXIS_LTRIGGER,
   MotionEvent.AXIS_RTRIGGER, MotionEvent.AXIS_GAS, MotionEvent.AXIS_BRAKE};
 }
 static final int[] STANDARD = layout(MotionEvent.AXIS_Z, MotionEvent.AXIS_RZ);
 private static final int[] ROTATION = layout(MotionEvent.AXIS_RX, MotionEvent.AXIS_RY);
 static int[] axes(boolean z, boolean rz, boolean rx, boolean ry) {
  return !(z && rz) && rx && ry ? ROTATION : STANDARD;
 }
 // Même hystérésis que berteAxes dans bridge.js. Entre les deux seuils,
 // la WebView maintient l’état précédent, y compris pour une diagonale.
 static int band(int index, float raw) {
  float v = value(raw);
  if (index >= 6) return v > .35f ? 2 : v > .2f ? 1 : 0;
  float magnitude = Math.abs(v);
  int level = magnitude > .5f ? 2 : magnitude > .3f ? 1 : 0;
  return v < 0 ? -level : level;
 }
 static float stick(float raw, float flat) {
  // Le jeu soustrait 20 % sur les deux sticks. Ramener la course utile
  // du pilote à cet intervalle pour démarrer à zéro, même avec un grand seuil.
  float axis = value(raw);
  if (!(flat > 0f && flat < 1f)) return axis;
  if (Math.abs(axis) <= flat) return 0f;
  if (flat <= .2f) return axis;
  float travel = (Math.abs(axis) - flat) / (1f - flat);
  return Math.copySign(.2f + .8f * travel, axis);
 }
 static float value(float raw) {
  return Float.isFinite(raw) ? Math.max(-1f, Math.min(1f, raw)) : 0f;
 }
}
