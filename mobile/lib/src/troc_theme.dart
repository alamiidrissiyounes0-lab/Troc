import 'package:flutter/material.dart';

/// TROC visual language: contemporary Moroccan urbanity, material and light.
abstract final class TrocPalette {
  static const chalk = Color(0xFFF4F1EA);
  static const paper = Color(0xFFFFFEFA);
  static const stone = Color(0xFFD9D2C6);
  static const ink = Color(0xFF202522);
  static const muted = Color(0xFF6E716B);
  static const clay = Color(0xFFB85E45);
  static const oxide = Color(0xFF7D4034);
  static const cobalt = Color(0xFF315A78);
  static const sage = Color(0xFF64766A);
  static const line = Color(0xFFE5DED3);
}

abstract final class TrocTheme {
  static ThemeData get light {
    const scheme = ColorScheme(
      brightness: Brightness.light,
      primary: TrocPalette.ink, onPrimary: TrocPalette.paper,
      secondary: TrocPalette.clay, onSecondary: Colors.white,
      tertiary: TrocPalette.cobalt, onTertiary: Colors.white,
      error: Color(0xFFB3261E), onError: Colors.white,
      surface: TrocPalette.paper, onSurface: TrocPalette.ink,
      surfaceContainerHighest: TrocPalette.chalk, onSurfaceVariant: TrocPalette.muted,
      outline: TrocPalette.stone, outlineVariant: TrocPalette.line,
      shadow: Color(0x1A202522), scrim: Color(0x66000000),
      inverseSurface: TrocPalette.ink, onInverseSurface: TrocPalette.paper,
      inversePrimary: Color(0xFFD7D0C5), surfaceTint: TrocPalette.clay,
    );
    return ThemeData(
      useMaterial3: true, colorScheme: scheme,
      scaffoldBackgroundColor: TrocPalette.chalk, fontFamily: 'Roboto',
      appBarTheme: const AppBarTheme(
        backgroundColor: TrocPalette.chalk, foregroundColor: TrocPalette.ink,
        elevation: 0, scrolledUnderElevation: 0, centerTitle: false,
        titleTextStyle: TextStyle(color: TrocPalette.ink, fontSize: 20, fontWeight: FontWeight.w800, letterSpacing: -.5),
      ),
      cardTheme: CardThemeData(
        color: TrocPalette.paper, surfaceTintColor: Colors.transparent,
        elevation: 0, margin: EdgeInsets.zero,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(18), side: const BorderSide(color: TrocPalette.line)),
      ),
      navigationBarTheme: NavigationBarThemeData(
        backgroundColor: TrocPalette.paper, surfaceTintColor: Colors.transparent,
        indicatorColor: TrocPalette.stone.withValues(alpha: .42), elevation: 0, height: 70,
        labelTextStyle: WidgetStateProperty.resolveWith((states) => TextStyle(
          color: states.contains(WidgetState.selected) ? TrocPalette.ink : TrocPalette.muted,
          fontSize: 11, fontWeight: states.contains(WidgetState.selected) ? FontWeight.w800 : FontWeight.w500,
        )),
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true, fillColor: TrocPalette.paper,
        border: OutlineInputBorder(borderRadius: BorderRadius.circular(14), borderSide: const BorderSide(color: TrocPalette.line)),
        enabledBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(14), borderSide: const BorderSide(color: TrocPalette.line)),
        focusedBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(14), borderSide: const BorderSide(color: TrocPalette.ink, width: 1.5)),
        contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 15),
      ),
      filledButtonTheme: FilledButtonThemeData(style: FilledButton.styleFrom(
        backgroundColor: TrocPalette.ink, foregroundColor: TrocPalette.paper,
        minimumSize: const Size.fromHeight(50), elevation: 0,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
        textStyle: const TextStyle(fontWeight: FontWeight.w700, letterSpacing: .1),
      )),
      outlinedButtonTheme: OutlinedButtonThemeData(style: OutlinedButton.styleFrom(
        foregroundColor: TrocPalette.ink, minimumSize: const Size.fromHeight(48),
        side: const BorderSide(color: TrocPalette.stone),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
      )),
      textTheme: const TextTheme(
        headlineLarge: TextStyle(color: TrocPalette.ink, fontSize: 34, height: 1.04, fontWeight: FontWeight.w800, letterSpacing: -1.1),
        headlineMedium: TextStyle(color: TrocPalette.ink, fontSize: 28, height: 1.08, fontWeight: FontWeight.w800, letterSpacing: -.8),
        titleLarge: TextStyle(color: TrocPalette.ink, fontSize: 20, fontWeight: FontWeight.w700),
        titleMedium: TextStyle(color: TrocPalette.ink, fontSize: 16, fontWeight: FontWeight.w700),
        bodyLarge: TextStyle(color: TrocPalette.ink, fontSize: 15, height: 1.45),
        bodyMedium: TextStyle(color: TrocPalette.muted, fontSize: 13, height: 1.45),
        labelLarge: TextStyle(fontSize: 13, fontWeight: FontWeight.w700),
      ),
    );
  }
}
