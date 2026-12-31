# What sensors measure: the numbers read at their sources

2026-12-28. A read-only check of `lvgl/src/measures.cpp`, `air.cpp`, `weather.cpp` and their cases, after their author said
that some values were written from memory or from summaries. Every source below was opened; where one couldn't be, it says so.

**No number in the code is wrong.** What needs changing is wording: comments that credit a source with a range or a figure
it doesn't state, and three things that couldn't be opened at a primary source.

## Agrees

- **Units**, all of them, with NIST SP 811 appendix B.8 (inch, foot, mile, nautical mile, pound, ounce, inHg and mmHg
  conventional, °F, K, standard gravity, gallons).
- **Heat index:** the nine coefficients and the high-humidity adjustment, with the NWS Weather Prediction Center's page and
  Rothfusz's note SR 90-23. The 16 chart cells in the test, with the NWS chart.
- **Wind chill:** the coefficients, with Environment Canada's own calculator; equal to the NWS form within 0.1 °F.
- **UV index:** the limits 3, 6, 8, 11, with WHO's "Global Solar UV Index: A Practical Guide" (2002), table 1.
- **CO2** 1000 and 2000 ppm, with the German environment agency (Bundesgesundheitsblatt 2008), table 4.
- **PM2.5** 15 and 75, with WHO's 2021 guidelines, table 0.1 (24-hour means).
- **VOC index** 100 on a scale to 500, with Sensirion's own note.
- **Humidity** 30 and 60 %, with the U.S. EPA's mould course.
- **Illuminance,** all nine bands and names, with Microsoft's table.
- **Beaufort,** all limits and thirteen names, with WMO-No. 8 chapter 5 (read in a copy hosted by the NWS).
- **Pressure trend,** with the Met Office's marine glossary.
- **The atmosphere's constants,** with the U.S. Standard Atmosphere 1976 and ISO 2533; the seven ISO table values in the tests.
- **Dew point:** 17.625 and 243.04 from -40 to 50 °C, with Alduchov and Eskridge's own report.

## To change, most important first

1. `air.hpp:23`, heat index range. "From 80 °F and 40 percent on" is the range of the NWS chart, not something the NWS or
   Rothfusz states. Say that the kit chose the chart's range, or follow the NWS rule. The 120 °F ceiling has no source: call
   it the kit's own, or use the chart's 110 °F.
2. The heat index test's label. The published values are the chart's; the chart leaves out the high-humidity adjustment that
   the code applies (at 80 °F and 100 % the chart shows 87, the code gives 89.3); 1.3 °F is Rothfusz's stated error.
3. The 11000 m test value. Write 226.32 as the 1976 table prints it, or say that 226.321 is worked out from its constants.
4. "2000 ft below the sea: 1089 hPa". Replace by a value read from a table (-600 m, 1087.4 hPa, 1976 table I) and a tighter
   tolerance.
5. `weather.hpp:239` and both READMEs. Name the document for Beaufort: WMO-No. 8, chapter 5, wind at 10 m.
6. `air.cpp:9-10`. The molar mass is the 1976 value 28.9644; ISO 2533 has 28.964420, with no visible effect. Reword "the
   value of 1976" for the gas constant. `air.hpp:15`: -610 m is the kit's own lower limit, not the standard's.
7. `air.hpp:25`, wind chill. The range is the NWS's (at most 50 °F, above 3 mph). Canada reports it only at or below 0 °C
   and from 5 km/h. -60 °C and 200 km/h are the kit's own. The -24 at 5 km/h is from Canada's formula; its table no longer
   has that row.
8. `weather.hpp:80`. The Met Office gives no number for "steady"; it is taken as below 0.1 hPa.
9. `weather.hpp:160-162`. The WHO particle values are means of 24 hours; the CO2 values are of the moment.
10. `weather.hpp:46`. The EPA's sentence is about mould; "dry" and "comfortable" are the kit's words.
11. `test_sensing.cpp:142`. The ISO 6709 example wasn't checked against the standard (it costs money); it was found as the
    same string on a W3C wiki. It is an example string and not where the mountain is.
12. `weather.cpp:248`. 870 and 1085 hPa as the altimeter's limits: cite a source or call them the kit's own. Not checked.
13. `air.hpp:21`, optional. Cite Alduchov and Eskridge directly, and that Lawrence's printed coefficient was corrected.
14. `weather.hpp:205`, optional. The UV tones are the kit's; WHO has five colours.

## Could not be checked at a primary source

Lawrence 2005 in full (the journal refuses automated readers); the DAfStb dew point table (not free); ISO 6709; the
altimeter's extremes; the 1976 table in feet.
