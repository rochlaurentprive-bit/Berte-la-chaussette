package fr.plouflesbains.berte;

import java.util.Arrays;

// Aucun appareil requis. Les valeurs numériques représentent le contrat Android / JS.
public final class PadMappingTest {
 private static void check(boolean ok) {
  if (!ok) throw new AssertionError();
 }
 public static void main(String[] args) {
  for (boolean active : new boolean[]{false,true})
   for (boolean focused : new boolean[]{false,true})
    check(GameActivity.Visibility.command(active,focused).equals(
     active && focused ? "window.berteWake?.()" : "window.berteSleep?.()"));
  int[] buttons = {96,97,99,100,102,103,104,105,109,108,106,107,19,20,21,22};
  for (int i = 0; i < buttons.length; i++) {
   check(PadMapping.button(0x401, buttons[i]) == i);
   check(PadMapping.button(0x1000010, buttons[i]) == i);
   check(PadMapping.button(0x201, buttons[i]) == (i >= 12 ? i : -1));
   check(PadMapping.button(0x101, buttons[i]) == -1);
  }
  check(PadMapping.button(0x201,23) == 0);
  check(PadMapping.button(0x201,4) == -1);
  for (int i=0;i<4;i++) {
   check(PadMapping.button(0x201,268+i)==18+i);
   check(PadMapping.button(0x401,268+i)==18+i);
   check(PadMapping.button(0x101,268+i)==-1);
  }
  int[] classic = {0,1,11,14,15,16,17,18,22,23};
  int[] alternate = {0,1,12,13,15,16,17,18,22,23};
  check(Arrays.equals(PadMapping.axes(true,true,true,true), classic));
  check(Arrays.equals(PadMapping.axes(false,false,true,true), alternate));
  check(Arrays.equals(PadMapping.axes(true,false,true,true), alternate));
  check(Arrays.equals(PadMapping.axes(false,false,true,false), classic));
  check(PadMapping.value(Float.NaN) == 0 && PadMapping.value(Float.POSITIVE_INFINITY) == 0);
  check(PadMapping.value(-1.6f) == -1 && PadMapping.value(.33f) == .33f);
  for (float sign : new float[]{-1f, 1f}) {
   for (float flat : new float[]{.21f,.3f,.5f,.75f}) {
    check(PadMapping.camera(sign * flat, flat) == 0f);
    for (int n=1;n<=100;n++) {
     float axis = sign * (flat + (1f-flat)*n/100f);
     float result = PadMapping.camera(axis,flat);
     check(Math.abs(result-sign*(.2f+.8f*n/100f)) < .00001f);
    }
   }
   check(PadMapping.camera(sign*.75f,.12f)==sign*.75f);
   check(PadMapping.camera(sign*.75f,Float.NaN)==sign*.75f);
   check(PadMapping.camera(Float.NaN,.35f)==0f);
   check(PadMapping.stick(sign * .23f, .25f) == 0f);
   check(PadMapping.stick(sign * .25f, .25f) == 0f);
   check(PadMapping.stick(sign * .26f, .25f) == sign * .26f);
   check(PadMapping.stick(sign * 1.25f, .25f) == sign);
   for (float invalid : new float[]{0f, -1f, 1f, Float.NaN, Float.POSITIVE_INFINITY})
    check(PadMapping.stick(sign * .31f, invalid) == sign * .31f);
  }
  check(PadMapping.stick(Float.NaN, .25f) == 0f);
  System.out.println("16 boutons, 4 diagonales, croix dédiée, 2 dispositions, bornes et zones mortes validés");
 }
}
