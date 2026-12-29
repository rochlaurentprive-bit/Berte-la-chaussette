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
    check(PadMapping.stick(sign * flat, flat) == 0f);
    float first = Math.abs(PadMapping.stick(sign * Math.nextUp(flat), flat));
    check(first >= .2f && first < .20001f);
    for (int n=1;n<=100;n++) {
     float axis = sign * (flat + (1f-flat)*n/100f);
     float result = PadMapping.stick(axis,flat);
     check(Math.abs(result-sign*(.2f+.8f*n/100f)) < .00001f);
    }
   }
   check(PadMapping.stick(sign*.75f,.12f)==sign*.75f);
   check(PadMapping.stick(sign*.75f,Float.NaN)==sign*.75f);
   check(PadMapping.stick(Float.NaN,.35f)==0f);
   check(PadMapping.stick(sign * .23f, .25f) == 0f);
   check(PadMapping.stick(sign * .25f, .25f) == 0f);
   check(Math.abs(PadMapping.stick(sign * .26f, .25f) - sign * (.2f + .8f / 75)) < .00001f);
   check(PadMapping.stick(sign * 1.25f, .25f) == sign);
   for (float invalid : new float[]{0f, -1f, 1f, Float.NaN, Float.POSITIVE_INFINITY})
    check(PadMapping.stick(sign * .31f, invalid) == sign * .31f);
  }
  check(PadMapping.stick(Float.NaN, .25f) == 0f);
  for (int axis = 4; axis < 10; axis++) {
   check(PadMapping.band(axis, Float.NaN) == 0);
   boolean hat = axis < 6;
   float low = hat ? .3f : .2f, high = hat ? .5f : .35f;
   for (int sign : new int[]{-1, 1}) {
    int direction = hat || sign > 0 ? sign : 0;
    check(PadMapping.band(axis, sign * low) == 0);
    check(PadMapping.band(axis, sign * Math.nextUp(low)) == direction);
    check(PadMapping.band(axis, sign * high) == direction);
    check(PadMapping.band(axis, sign * Math.nextUp(high)) == 2 * direction);
    check(PadMapping.band(axis, sign) == 2 * direction);
   }
  }
  float[][] samples = new float[7][10];
  GameActivity.MotionBatch batch = new GameActivity.MotionBatch() {
   @Override float read(int axis, int h) { return samples[h][axis]; }
  };
  String rest = batch.command(7,0);
  check(batch.command(7,6).equals(rest));
  // Le stick seul ne rejoue pas les anciens déplacements.
  samples[0][0] = .3f;
  check(batch.command(7,6).equals(rest));
  samples[0][0] = 0;
  samples[1][0] = .3f;
  String shortMove = batch.command(7,6);
  check(shortMove.startsWith("window.berteMenuAxes") && shortMove.endsWith(rest));
  check(shortMove.split(";").length == 2);
  samples[1][0] = 0;
  samples[0][4] = samples[1][4] = -1;
  samples[0][5] = samples[1][5] = 1;
  samples[2][7] = .8f;
  samples[3][7] = .3f;
  samples[5][8] = 1;
  String command = batch.command(7,6);
  check(command.split(";").length == 6);
  check(command.endsWith(rest));
  if (args.length > 0) {
   System.out.print(command);
   for(float[] sample : samples) Arrays.fill(sample,0);
   samples[1][1] = .8f;
   samples[2][1] = .45f;
   samples[4][1] = -.9f;
   String flicks = batch.command(7,6);
   check(flicks.endsWith(rest));
   System.out.print(flicks);
   // Le pouce passe de la droite au bas sans quitter la même plage
   // sur aucun des deux axes. La position intermédiaire reste neutre
   // pour le changement de direction grâce à la marge de 0,18.
   for(float[] sample : samples) Arrays.fill(sample,0);
   samples[1][0] = .9f; samples[1][1] = .65f;
   samples[2][0] = .77f; samples[2][1] = .71f;
   samples[3][0] = .65f; samples[3][1] = .9f;
   samples[4][0] = .71f; samples[4][1] = .77f;
   String turn = batch.command(7,6);
   check(turn.endsWith(rest));
   System.out.print(turn);
   for(float[] sample : samples) Arrays.fill(sample,0);
   // Chaque stick se recentre puis repart dans le même MOVE.
   samples[0][0] = samples[0][2] = .8f;
   samples[1][2] = .8f;
   samples[2][0] = samples[3][0] = .29f;
   samples[3][2] = -.72f;
   System.out.println();
   System.out.print(batch.command(7,3));
   return;
  }
  System.out.println("16 boutons, 4 diagonales, croix dédiée, 2 dispositions, bornes et zones mortes validés");
 }
}
