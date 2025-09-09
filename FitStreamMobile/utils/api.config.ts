interface ApiConfig {
    backendUrl: string;
    logApiCalls: boolean;
}

export const apiConfig: ApiConfig = {
    // Use local network IP (ensure phone and computer are on the same network)
    backendUrl: "http://172.20.10.2:3000/api", // Updated IP address
    
    // Alternative configurations (uncomment as needed):
    // backendUrl: "http://localhost:3000/api", // Only works with simulator
    // backendUrl: "http://127.0.0.1:3000/api", // Only works with simulator
    // backendUrl: "http://10.0.0.230:3000/api", // Previous configuration
    // backendUrl: "http://10.0.0.158:3000/api", // Previous configuration
    // backendUrl: "http://192.168.1.95:3000/api", 
    
    // Log API calls in development environment
    logApiCalls: true,
};

// Helper function for debugging API calls
export const logApiCall = (url: string, method: string, body?: any): void => {
    if (apiConfig.logApiCalls) {
        console.log(`API Call: ${method} ${url}`);
        if (body) {
            console.log('Request Body:', JSON.stringify(body));
        }
    }
};
