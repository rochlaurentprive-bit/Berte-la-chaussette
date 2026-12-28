package fr.plouflesbains.berte;
import android.app.Activity;
import android.os.Bundle;
import android.view.*;
import android.webkit.*;
import android.graphics.Color;
import android.hardware.input.InputManager;
import java.io.*;
public final class GameActivity extends Activity implements InputManager.InputDeviceListener {
 private static final String URL="https://appassets.androidplatform.net/index.html";
 private WebView game;
 private InputManager inputs;
 private void full(){
  getWindow().getDecorView().setSystemUiVisibility(5894);
 }
 @Override public void onCreate(Bundle b){
  super.onCreate(b);
  getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
  full();
  inputs=(InputManager)getSystemService(INPUT_SERVICE);
  game=new WebView(this);
  game.setBackgroundColor(Color.rgb(33,23,53));
  WebSettings w=game.getSettings();
  w.setJavaScriptEnabled(true);w.setDomStorageEnabled(true);
  w.setAllowFileAccess(false);w.setAllowContentAccess(false);
  w.setMediaPlaybackRequiresUserGesture(false);
  w.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
  game.setWebViewClient(new WebViewClient(){
    @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest q){return !URL.equals(q.getUrl().toString());}
    @Override public WebResourceResponse shouldInterceptRequest(WebView v,WebResourceRequest q){
     if(URL.equals(q.getUrl().toString()))try{
      return new WebResourceResponse("text/html","UTF-8",getAssets().open("index.html",android.content.res.AssetManager.ACCESS_STREAMING));
     }catch(IOException ignored){}
     return new WebResourceResponse("text/plain","UTF-8",new ByteArrayInputStream(new byte[0]));
    }
  });
  setContentView(game);game.requestFocus();game.loadUrl(URL);
 }
 @Override public void onWindowFocusChanged(boolean f){super.onWindowFocusChanged(f);if(f)full();}
 private void js(String s){if(game!=null)game.evaluateJavascript(s,null);}
 @Override public void onPause(){
  inputs.unregisterInputDeviceListener(this);
  js("window.berteSleep?.()");game.onPause();super.onPause();
 }
 @Override public void onResume(){
  super.onResume();game.onResume();inputs.registerInputDeviceListener(this,null);
  js("window.berteWake?.()");full();
 }
 @Override public void onDestroy(){game.destroy();game=null;super.onDestroy();}
 @Override public void onBackPressed(){
  game.evaluateJavascript("window.berteBack?.()",new ValueCallback<String>(){ public void onReceiveValue(String value){if(!"true".equals(value))finish();}});
 }
 @Override public void onInputDeviceRemoved(int id){js("window.berteReset?.("+id+")");}
 @Override public void onInputDeviceAdded(int id){}
 @Override public void onInputDeviceChanged(int id){}
 private static final int[] BUTTONS={96,97,99,100,102,103,104,105,109,108,106,107,19,20,21,22};
 @Override public boolean dispatchKeyEvent(KeyEvent e){
  if(e.isFromSource(InputDevice.SOURCE_GAMEPAD)||e.isFromSource(InputDevice.SOURCE_JOYSTICK)){
   for(int i=0;i<BUTTONS.length;i++)if(e.getKeyCode()==BUTTONS[i]){
    if(e.getRepeatCount()==0)js("window.berteKey?.("+i+","+(e.getAction()==KeyEvent.ACTION_DOWN)+","+e.getDeviceId()+")");
    return true;
   }
  }
  return super.dispatchKeyEvent(e);
 }
 @Override public boolean dispatchGenericMotionEvent(MotionEvent e){
  if(e.isFromSource(InputDevice.SOURCE_JOYSTICK)&&e.getAction()==MotionEvent.ACTION_MOVE){
   StringBuilder b=new StringBuilder("window.berteAxes?.([");
   for(int axis:new int[]{0,1,11,14,15,16,17,18,23,22})b.append(e.getAxisValue(axis)).append(",");
   js(b.append("],").append(e.getDeviceId()).append(")").toString());return true;
  }
  return super.dispatchGenericMotionEvent(e);
 }
}
