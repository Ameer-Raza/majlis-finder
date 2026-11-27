import { useRef } from 'react';
import { View, StyleSheet } from 'react-native';
import { WebView } from 'react-native-webview';

// react-native-webview's current type definitions haven't caught up to
// React 19's stricter component types yet — this cast avoids a spurious
// compile error without changing anything at runtime.
const WebViewAny = WebView as any;

export type MapMarker = {
  id: string;
  latitude: number;
  longitude: number;
  title: string;
};

type Props = {
  markers: MapMarker[];
  onMarkerPress?: (id: string) => void;
  initialLat?: number;
  initialLng?: number;
};

// Hyderabad city-center default, used when there are no located Majalis yet
// (most Majalis will have no lat/long until an organiser pastes a Google
// Maps link, since we don't call any paid geocoding API).
const DEFAULT_LAT = 17.385;
const DEFAULT_LNG = 78.4867;

function buildHtml(markers: MapMarker[], centerLat: number, centerLng: number): string {
  const markerJs = markers
    .map(
      (m) => `
      L.marker([${m.latitude}, ${m.longitude}])
        .addTo(map)
        .bindPopup(${JSON.stringify(m.title)})
        .on('click', () => {
          window.ReactNativeWebView.postMessage(${JSON.stringify(m.id)});
        });`
    )
    .join('\n');

  return `
<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
  <style>
    html, body, #map { height: 100%; margin: 0; padding: 0; }
  </style>
</head>
<body>
  <div id="map"></div>
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
  <script>
    const map = L.map('map').setView([${centerLat}, ${centerLng}], 12);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);
    ${markerJs}
  </script>
</body>
</html>`;
}

export function OsmMapView({ markers, onMarkerPress, initialLat, initialLng }: Props) {
  const webviewRef = useRef<WebView>(null);

  const center =
    markers.length > 0
      ? { lat: markers[0].latitude, lng: markers[0].longitude }
      : { lat: initialLat ?? DEFAULT_LAT, lng: initialLng ?? DEFAULT_LNG };

  const html = buildHtml(markers, center.lat, center.lng);

  return (
    <View style={styles.container}>
      <WebViewAny
        ref={webviewRef}
        originWhitelist={['*']}
        source={{ html }}
        style={styles.webview}
        onMessage={(event: { nativeEvent: { data: string } }) => onMarkerPress?.(event.nativeEvent.data)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  webview: { flex: 1, backgroundColor: 'transparent' },
});
