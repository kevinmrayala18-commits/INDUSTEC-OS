/* La sesion remota usa Android Keystore: nunca guardamos contraseñas. */
import { SecureStoragePlugin } from 'capacitor-secure-storage-plugin';
window.INDUSTEC_SECURE_STORAGE = SecureStoragePlugin;
