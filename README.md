# Habla y Organiza

Asistente de productividad en español para escritorio. Las tareas, el historial y las preferencias se guardan en el navegador.

## Ejecutar

~~~sh
npm install
npm run dev
~~~

Abre http://127.0.0.1:5173. En Windows, usa npm.cmd si PowerShell bloquea npm.ps1. Para compilar, ejecuta npm run build. La carpeta dist se puede servir como sitio estático en modo local.

## Dictado y extracción

En Asistente IA, escribe o dicta un mensaje como «Enviar el informe mañana y comprar pan el viernes». Usa Chrome o Edge con permiso de micrófono desde localhost o HTTPS. El reconocimiento depende del navegador y puede requerir conexión. Revisa las tareas detectadas, confirma cualquier fecha u hora ambigua y guarda la selección.

La extracción local usa reglas para acciones y expresiones de fecha frecuentes. Los días de semana sin calificativo se interpretan como la próxima ocurrencia. Si el día coincide con hoy, se pide confirmación. Las fechas sin año, las horas de 12 horas sin indicador y las expresiones vagas también requieren confirmación.

## IA en línea opcional

Copia .env.example a .env.local y define OPENAI_API_KEY. Puedes cambiar OPENAI_MODEL. Reinicia Vite y activa «Usar IA en línea» en Configuración. La ruta local /api/extract utiliza la clave en el servidor y la extracción local se aplica si la ruta falla. Para un despliegue web con IA, sirve esa ruta desde un backend propio con la clave en el entorno del servidor. [Referencia de OpenAI](https://developers.openai.com/api/reference/resources/chat/subresources/completions/methods/create)
