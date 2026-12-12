// Modo edición: muestra los enlaces «editar» que llevan al CMS.
// Se activa o desactiva visitando #/edit, y se guarda solo en este navegador.
// No protege nada (el acceso real lo da el inicio de sesión del CMS): solo evita
// enseñar a los visitantes un botón que no pueden usar.
import { ref } from 'vue'

const KEY = 'geegee-edit-mode'

/** Quien ya ha entrado en el CMS desde este navegador también lo ve. */
const signedIn = () => !!(localStorage.getItem('decap-cms-user') || localStorage.getItem('netlify-cms-user'))

export const editMode = ref(localStorage.getItem(KEY) === '1' || signedIn())

export function toggleEditMode() {
  const on = !editMode.value
  if (on) localStorage.setItem(KEY, '1')
  else localStorage.removeItem(KEY)
  editMode.value = on
}

/** Dirección de edición en el CMS. Sin `entry`, abre el formulario de una nueva. */
export const editUrl = (collection: string, entry?: string) =>
  `/admin/#/collections/${collection}/${entry ? `entries/${entry}` : 'new'}`
