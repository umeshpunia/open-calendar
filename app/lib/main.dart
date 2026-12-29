import 'package:material_ui/material_ui.dart';
import 'package:flutter/services.dart' show rootBundle;

import 'data.dart';
import 'screens.dart';
import 'strings.dart';

void main() => runApp(KhulaCalendarApp(load: () => rootBundle.loadString('assets/data.json')));

class KhulaCalendarApp extends StatefulWidget {
  const KhulaCalendarApp({super.key, required this.load, this.now = DateTime.now});

  /// Where the data comes from. Tests pass their own.
  final Future<String> Function() load;
  final DateTime Function() now;

  @override
  State<KhulaCalendarApp> createState() => _KhulaCalendarAppState();
}

class _KhulaCalendarAppState extends State<KhulaCalendarApp> {
  late final Future<CalendarData> _data = widget.load().then(CalendarData.parse);
  String _lang = 'hi';

  ThemeData _theme(Brightness b) => ThemeData(
        colorScheme: ColorScheme.fromSeed(seedColor: const Color(0xFFC4231C), brightness: b),
      );

  @override
  Widget build(BuildContext context) {
    final s = Strings(_lang);
    return MaterialApp(
      title: s.appName,
      theme: _theme(Brightness.light),
      darkTheme: _theme(Brightness.dark),
      home: FutureBuilder<CalendarData>(
        future: _data,
        builder: (context, snap) {
          if (snap.hasError) return Scaffold(body: Center(child: Text(s.loadError)));
          if (!snap.hasData) return const Scaffold(body: Center(child: CircularProgressIndicator()));
          return StatesScreen(
            data: snap.data!,
            strings: s,
            now: widget.now,
            onLanguage: (l) => setState(() => _lang = l),
          );
        },
      ),
    );
  }
}
