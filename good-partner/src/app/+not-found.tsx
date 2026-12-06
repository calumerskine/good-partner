import { Redirect } from "expo-router";

/** No path but the app's one route exists: anything else goes back to it, never to the router's error page (D2). */
export default function NotFound() {
  return <Redirect href="/" />;
}
