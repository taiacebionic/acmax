#ifndef PRAYERTIMES_H
#define PRAYERTIMES_H

#include <Arduino.h>
#include <math.h>

// Fungsi Trigonometri Asas (Darjah)
inline double dsin(double d) { return sin(d * M_PI / 180.0); }
inline double dcos(double d) { return cos(d * M_PI / 180.0); }
inline double dasin(double x) { return asin(x) * 180.0 / M_PI; }
inline double datan2(double y, double x) { return atan2(y, x) * 180.0 / M_PI; }
inline double fixangle(double a) { return a - 360.0 * floor(a / 360.0); }
inline double fixhour(double a) { return a - 24.0 * floor(a / 24.0); }

// Enjin Pengiraan 5 Waktu Solat Berdasarkan Koordinat GPS & Tarikh
inline void kiraWaktuSolat(int year, int month, int day, double lat, double lon, double tz, int hours[], int mins[]) {
  // Pengiraan Hari Julian (Julian Day)
  double d = (floor(365.25 * (year + 4716)) + floor(30.6001 * (month + 1)) + day - 1524.5) - 2451545.0;
  
  // Posisi Matahari
  double g = fixangle(357.529 + 0.98560028 * d);
  double q = fixangle(280.459 + 0.98564736 * d);
  double L = fixangle(q + 1.915 * dsin(g) + 0.020 * dsin(2 * g));
  double e = 23.439 - 0.00000036 * d;
  double RA = datan2(dcos(e) * dsin(L), dcos(L)) / 15.0;
  double EqT = q / 15.0 - fixhour(RA);
  double Decl = dasin(dsin(e) * dsin(L));
  double dhuhr = fixhour(12.0 + tz - lon / 15.0 - EqT);

  auto getSunAngle = [&](double angle, bool isFajr) {
    double cosH = (-dsin(angle) - dsin(lat) * dsin(Decl)) / (dcos(lat) * dcos(Decl));
    if (cosH > 1.0) cosH = 1.0;
    if (cosH < -1.0) cosH = -1.0;
    double H = acos(cosH) * 180.0 / M_PI / 15.0;
    return isFajr ? (dhuhr - H) : (dhuhr + H);
  };

  auto getAsr = [&]() {
    double phi = fabs(lat - Decl);
    double cosH = (dsin(atan(1.0 / (1.0 + tan(phi * M_PI / 180.0)))) - dsin(lat) * dsin(Decl)) / (dcos(lat) * dcos(Decl));
    if (cosH > 1.0) cosH = 1.0;
    if (cosH < -1.0) cosH = -1.0;
    return dhuhr + (acos(cosH) * 180.0 / M_PI / 15.0);
  };

  double rawTimes[5];
  rawTimes[0] = getSunAngle(18.0, true);   // Subuh (18 darjah)
  rawTimes[1] = dhuhr;                     // Zohor
  rawTimes[2] = getAsr();                  // Asar (Syafi'i / Standard)
  rawTimes[3] = getSunAngle(0.833, false); // Maghrib (0.833 darjah)
  rawTimes[4] = getSunAngle(17.0, false);  // Isyak (17 darjah)

  for (int i = 0; i < 5; i++) {
    double t = fixhour(rawTimes[i] + 0.5 / 60.0); // Pembundaran minit terhampir
    hours[i] = (int)t;
    mins[i]  = (int)((t - hours[i]) * 60.0);
  }
}

#endif // PRAYERTIMES_H