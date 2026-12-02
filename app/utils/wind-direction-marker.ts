import windToColour from 'winds-mobi-client-web/helpers/wind-to-colour';

interface WindDirectionMarkerColours {
  lineColor: string;
  fillColor: string;
}

// Mirrors the map marker's outline/hub convention (see station-favicon.ts):
// the ring stays the wind-speed colour, and the center is only filled with
// the gusts colour when gusts fall in a different wind band -- otherwise
// it looks like a hollow ring. Highcharts draws the connecting line as one
// path underneath all the markers, so a truly empty centre would show that
// line through it; instead the centre is filled with the card's own colour
// (`--wind-marker-hollow` in app/styles/app.css, light and dark aware).
export function windDirectionMarkerColours(
  speed: number,
  gusts: number
): WindDirectionMarkerColours {
  const speedColour = windToColour(speed);
  const gustsColour = windToColour(gusts);

  return {
    lineColor: speedColour,
    fillColor:
      gustsColour === speedColour ? 'var(--wind-marker-hollow)' : gustsColour,
  };
}
