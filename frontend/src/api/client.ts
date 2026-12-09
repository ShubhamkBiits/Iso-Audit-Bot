import axios from 'axios';
export const api=axios.create({baseURL:import.meta.env.VITE_API_BASE_URL||'/api/v1',headers:{'Content-Type':'application/json'}});
api.interceptors.response.use(r=>r,e=>{const status=e?.response?.status; if(status===403)e.message=e.response?.data?.detail||'Your account does not have permission to perform this action.'; if(status===404)e.message='The requested item was not found.'; if(status===409||status===422)e.message=e.response?.data?.detail||'The request could not be completed. Review the details and try again.';return Promise.reject(e)});
export const mockMode=import.meta.env.VITE_USE_MOCKS!=='false';
