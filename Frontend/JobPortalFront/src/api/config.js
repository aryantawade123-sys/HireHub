const endpoint = import.meta.env.VITE_API_URL;
const API_URL = endpoint?.startsWith("/") ? window.location.origin + endpoint : endpoint || (import.meta.env.DEV ? window.location.origin + '/backend' : 'http://localhost:8080');
export default API_URL;

export async function authRequest(url, options) {
  const unavailable = import.meta.env.DEV && !import.meta.env.VITE_API_URL
    ? 'Cannot reach HireHub. Check that Spring Boot is running on port 8080.'
    : 'Cannot reach HireHub. Check your connection and try again.'
  let response
  try {
    response = await fetch(url, options)
  } catch {
    throw new Error(unavailable)
  }
  if (response.status >= 500) {
    if (response.status === 500 && !response.headers.get('content-type')?.includes('json')) {
      throw new Error(unavailable)
    }
    throw new Error('HireHub server error. Please try again later.')
  }
  if (response.status === 429) throw new Error('Too many attempts. Please try again later.')
  return response
}
