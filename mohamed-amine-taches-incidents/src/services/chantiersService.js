import { apiFetch } from './api';

export const getChantiers = () => apiFetch('/chantiers.php');
