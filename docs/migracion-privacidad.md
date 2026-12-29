# Cerrar el acceso a los datos de transportistas

Guía para pasar el proyecto real al esquema nuevo. Los pasos van en este orden y, desde el 3, sin pausas.

## Qué cambia

- Sin sesión no se lee ni se escribe nada, ni en Firestore ni en Storage.
- El formulario por link pide el DNI y lo comprueba la función `openForm` en el servidor. Si coincide, da una sesión que solo sirve para ese transportista.
- La sesión se corta si se desactiva al transportista o si cambia su link.
- Después de 5 DNI incorrectos, ese link espera 15 minutos.

## Antes de empezar

- Plan Blaze activo en Firebase.
- Node 22.18 o más nuevo, y el [SDK de Google Cloud](https://cloud.google.com/sdk/docs/install) (`gcloud`).
- Estos pasos usan `PROYECTO` como ID del proyecto y `BUCKET` como nombre del bucket. Son los valores de `VITE_FIREBASE_PROJECT_ID` y `VITE_FIREBASE_STORAGE_BUCKET`.

```bash
npx firebase-tools@15.40.0 login
```

```bash
npm ci && npm --prefix functions ci
```

## 1. Copia de seguridad

```bash
gcloud firestore export gs://BUCKET/backups/antes-de-privacidad --project PROYECTO
```

Queda dentro del mismo bucket, en una carpeta que las reglas no dejan leer desde la web.

## 2. Función de verificación

```bash
npx firebase-tools@15.40.0 deploy --only functions --project PROYECTO
```

La función necesita permiso para firmar las sesiones. Su cuenta de servicio es la predeterminada de Compute Engine, `NUMERO-compute@developer.gserviceaccount.com`. El número del proyecto sale de:

```bash
gcloud projects describe PROYECTO --format="value(projectNumber)"
```

El permiso se da sobre esa misma cuenta, no sobre todo el proyecto:

```bash
gcloud iam service-accounts add-iam-policy-binding NUMERO-compute@developer.gserviceaccount.com --member="serviceAccount:NUMERO-compute@developer.gserviceaccount.com" --role="roles/iam.serviceAccountTokenCreator" --project PROYECTO
```

## 3. Web

Vercel publica automáticamente lo que llega a `main`. **No subas a `main` hasta terminar el paso 2:** sin la función, ningún transportista puede abrir su formulario.

Primero sube los cambios a otra rama y haz la comprobación de abajo en la vista previa que crea Vercel. La vista previa usa el proyecto real si tiene las mismas variables `VITE_FIREBASE_*`. Si todo anda, pásalos a `main`. La web nueva funciona también con las reglas viejas, así que no hay corte.

El panel descarga las fotos para ajustarlas y para armar el PDF. El navegador solo lo permite si el bucket tiene esta configuración, que se aplica una vez desde la raíz del repositorio:

```bash
gcloud storage buckets update gs://BUCKET --cors-file=cors.json --project PROYECTO
```

Reemplaza la configuración CORS que tenga el bucket. Para verla antes:

```bash
gcloud storage buckets describe gs://BUCKET --format="default(cors_config)" --project PROYECTO
```

**Comprueba antes de seguir:** abre el link de un transportista, escribe su DNI y sube un archivo. En el panel, descarga su PDF y fíjate que traiga las fotos. Si aparece "No pudimos abrir el formulario" con el DNI correcto, falta el permiso del paso 2. Tarda unos minutos en aplicarse. El detalle está en los registros de `openForm`, en la consola de Firebase.

## 4. Reglas

```bash
npx firebase-tools@15.40.0 deploy --only firestore:rules,storage --project PROYECTO
```

Si pregunta por el permiso para que Storage lea Firestore, acéptalo: las reglas de archivos lo necesitan.

Vuelve a comprobar un formulario y el panel. Si algo falla, las reglas anteriores se recuperan desde la consola de Firebase, en el historial de reglas. Recuperarlas también reabre los datos.

## 5. Migración

Las reglas nuevas no anulan lo que ya se haya copiado. Los links son los mismos, y cada URL de archivo lleva una clave propia que la abre sin pasar por las reglas. El script cambia las dos cosas.

Hazlo en un momento sin transportistas cargando documentos: a quien tenga el formulario abierto se le corta la sesión.

```bash
gcloud auth application-default login
```

Primero la simulación, que no cambia nada:

```bash
cd functions && node scripts/migrate-privacy.ts --project PROYECTO --bucket BUCKET
```

Después, la corrida real:

```bash
cd functions && node scripts/migrate-privacy.ts --project PROYECTO --bucket BUCKET --apply
```

Al terminar abre las URLs anteriores para comprobar que ya no funcionan. Tiene que decir `siguen abriendo: 0`.

- Si se interrumpe, córrelo de nuevo: saltea a quienes ya migró, y no les cambia otra vez el link. El avance queda en `migrations/privacy`.
- La simulación lista archivos que ningún transportista usa, como fotos de DNI reemplazadas. Para borrarlos, agrega `--delete-orphans` a la corrida real. **No se puede deshacer:** revisa antes la lista.

## 6. Enviar los links nuevos

Todos los links anteriores dejan de funcionar. Copia el nuevo desde la ficha de cada transportista en el panel y envíaselo.

## Lo que la migración no puede hacer

No recupera datos ni archivos que alguien ya haya descargado mientras estaban abiertos.

## Pruebas

```bash
npm run test:rules
```

Prueba las reglas, la función y la migración en emuladores locales. Necesita Java 21 o más nuevo y no toca el proyecto real.
