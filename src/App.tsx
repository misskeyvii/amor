import { BrowserRouter } from "react-router-dom";
import { AppRoutes } from "./router";

declare const __BASE_PATH__: string;

function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  );
}

export default App;
