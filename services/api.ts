
const BASE_URL = 'https://jsonblob.com/api/jsonBlob';

const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

const fetchWithRetry = async (url: string, options: RequestInit, retries = 3): Promise<Response> => {
    const controller = new AbortController();
    // Increased timeout to 45s for slow connections
    const id = setTimeout(() => controller.abort(), 45000); 

    const config: RequestInit = {
        ...options,
        signal: controller.signal,
        mode: 'cors',
        credentials: 'omit',
        referrerPolicy: 'no-referrer', 
        cache: 'no-cache',
    };
    
    // Remove keepalive if present as it can conflict with some cors/payload settings
    if ('keepalive' in config) {
        delete (config as any).keepalive;
    }

    try {
        // Fail fast if offline
        if (!navigator.onLine) {
            throw new Error('No Internet Connection');
        }

        const response = await fetch(url, config);
        clearTimeout(id);

        // Retry on server errors (5xx) or rate limits (429)
        if (!response.ok && (response.status >= 500 || response.status === 429)) {
             if (retries > 0) {
                // Exponential backoff
                await wait(2000 * (4 - retries)); 
                return fetchWithRetry(url, options, retries - 1);
             }
        }
        return response;
    } catch (error: any) {
        clearTimeout(id);
        
        if (error.name === 'AbortError') {
             throw new Error('Request Timeout: Server took too long to respond.');
        }

        // Only retry on network errors (TypeError) if we are still online
        if (retries > 0 && navigator.onLine) {
             await wait(2000 * (4 - retries));
             return fetchWithRetry(url, options, retries - 1);
        }
        throw error;
    }
};

export const createSession = async (data: any) => {
  const response = await fetchWithRetry(BASE_URL, {
    method: 'POST',
    headers: { 
        'Content-Type': 'application/json', 
        'Accept': 'application/json' 
    },
    body: JSON.stringify(data)
  });
  
  if (response.status === 413) throw new Error('Payload Too Large: Remove images to sync.');
  if (!response.ok) throw new Error(`Sync Init Failed: ${response.status}`);
  
  const location = response.headers.get('Location') || response.headers.get('location'); 
  if (!location) throw new Error('No session ID received from server. CORS header missing?');
  
  const id = location.split('/').pop();
  return id;
};

export const getSession = async (id: string) => {
    const response = await fetchWithRetry(`${BASE_URL}/${id}`, {
        method: 'GET',
        headers: { 'Accept': 'application/json' }
    });
    if (!response.ok) throw new Error('Session not found');
    return await response.json();
};

export const updateSession = async (id: string, data: any) => {
    const response = await fetchWithRetry(`${BASE_URL}/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify(data)
    });
    
    if (response.status === 413) throw new Error('Payload Too Large');
    if (!response.ok) throw new Error(`Sync Update Failed: ${response.status}`);
    
    return true;
};
