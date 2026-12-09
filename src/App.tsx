import Router from "./router";
import ErrorBoundary from "./components/common/ErrorBoundary";
import { API_CONFIG } from "./api/constants";

function App() {
    console.log(API_CONFIG.BASE_URL)
    return (
        <ErrorBoundary>
            <Router />
        </ErrorBoundary>
    );

}

export default App;
