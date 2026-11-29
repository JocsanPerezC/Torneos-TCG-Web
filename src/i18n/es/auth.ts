// Cuenta: registro e inicio de sesión, consentimiento, documentos legales y perfil. Textos en español: mantén las mismas claves en src/i18n/en/auth.ts.
export const auth = {
  auth: {
    errors: {
      required: 'Este campo es obligatorio.',
      nameTooLong: 'El nombre puede tener hasta 80 caracteres.',
      emailInvalid: 'Escribe un correo válido, por ejemplo nombre@gmail.com.',
      emailTaken: 'Ya existe una cuenta con este correo. Inicia sesión o recupera tu contraseña.',
      passwordShort: 'La contraseña debe tener al menos 8 caracteres.',
      passwordLong: 'La contraseña puede tener hasta 128 caracteres.',
      invalidCredentials: 'El correo o la contraseña no son correctos.',
      tooManyAttempts: 'Demasiados intentos seguidos. Espera un momento y vuelve a probar.',
      registrationUnavailable:
        'No se pudo completar el registro. Si ya tienes una cuenta, inicia sesión o recupera tu contraseña.',
      captchaRequired: 'Completa la verificación de seguridad para continuar.',
      captchaFailed: 'No se pudo validar la verificación de seguridad. Inténtalo de nuevo.',
      emailNotConfirmed:
        'Confirma tu correo con el enlace que te enviamos antes de iniciar sesión.',
    },
    emailPlaceholder: 'correo@gmail.com',
    login: 'Inicia sesión',
    register: 'Crea tu cuenta',
    recovery: 'Recupera tu contraseña',
    reset: 'Crea una contraseña nueva',
    confirmPassword: 'Confirmar contraseña',
    newPassword: 'Nueva contraseña',
    yourName: 'Tu nombre',
    yourNickname: 'Cómo te conocen en la mesa',
    nicknameHelp:
      'Es lo que verán los demás en torneos y clasificaciones. Tu nombre queda privado.',
    nicknameTaken: 'Ese apodo ya está en uso. Prueba con otro.',
    nicknameInvalid: 'El apodo debe tener entre 2 y 24 caracteres.',
    nicknameStepTitle: 'Elige tu apodo',
    continue: 'Continuar',
    sendInstructions: 'Enviar instrucciones',
    updatePassword: 'Actualizar contraseña',
    processing: 'Procesando…',
    noAccount: '¿No tienes cuenta? Regístrate',
    backToLogin: 'Volver al inicio de sesión',
    forgotPassword: 'Olvidé mi contraseña',
    hidePassword: 'Ocultar contraseña',
    showPassword: 'Mostrar contraseña',
    localMode: 'Configura Supabase para activar el acceso real; el modo demo no requiere cuenta.',
    passwordsMismatch: 'Las contraseñas no coinciden.',
    recoverySent: 'Revisa tu correo para continuar con la recuperación.',
    recoveryLinkOpened: 'El enlace ya se abrió',
    recoveryLinkOpenedDescription:
      'Continúa en la pestaña que se abrió desde el correo. Esta ya no se puede usar para cambiar la contraseña.',
    closeTabHelp: 'Si el navegador no cierra esta pestaña, ciérrala manualmente.',
    resetPasswordDescription: 'Escribe y confirma la nueva contraseña para tu cuenta.',
    passwordReset: 'Tu contraseña se actualizó correctamente.',
    passwordResetDescription: 'Iniciando sesión…',
    invalidResetLink: 'Este enlace ya no es válido o venció. Solicita uno nuevo para continuar.',
    requestNewLink: 'Solicitar un enlace nuevo',
    operationFailed: 'No se pudo completar la operación.',
    confirming: 'Confirmando tu cuenta…',
    confirmed: '¡Cuenta confirmada!',
    reviewConfirmation: 'Revisa la confirmación',
    confirmedDescription:
      'Ya puedes cerrar esta pestaña y volver a la ventana original. Entrarás al panel automáticamente.',
    confirmationDescription:
      'Estamos validando el enlace. Espera un momento o vuelve a abrir el enlace del correo.',
    closeTab: 'Cerrar pestaña',
    googleUnavailable: 'Supabase no está configurado para iniciar sesión con Google.',
    googleFailed: 'No se pudo iniciar sesión con Google.',
    continueWith: 'o continuar con',
    redirectingGoogle: 'Redirigiendo a Google…',
    signInGoogle: 'Iniciar sesión con Google',
    continueGoogle: 'Continuar con Google',
    legalAgreement: 'He leído y acepto los',
    legalAgreementConnector: ' y ',
    terms: 'Términos y condiciones',
    privacy: 'Política de privacidad',
    legalAgreementSuffix: '.',
    legalConsentRequired:
      'Debes aceptar los Términos y condiciones y la Política de privacidad para crear una cuenta.',
    roleQuestion: '¿Cómo usarás la plataforma?',
    roleHelp: 'Tu rol define la experiencia de tu cuenta.',
    invitationPlayerTitle: 'Tu cuenta será de jugador',
    invitationPlayerHelp: 'Esta invitación se asociará a una cuenta de jugador.',
    roleSaveFailed: 'No se pudo guardar tu rol. Inténtalo de nuevo.',
    rolePlayer: 'Jugador',
    rolePlayerDescription: 'Únete a torneos, consulta tus mesas e historial.',
    roleOrganizer: 'Organizador',
    roleOrganizerDescription: 'Crea torneos, administra participantes y comparte invitaciones.',
  },
  legalConsent: {
    title: 'Acepta los documentos legales',
    description: 'Antes de usar tu nueva cuenta, revisa y acepta los siguientes documentos.',
    required:
      'Debes aceptar los Términos y condiciones y la Política de privacidad para continuar.',
    saveFailed: 'No se pudo guardar tu aceptación. Inténtalo de nuevo.',
    saving: 'Guardando…',
  },
  legal: {
    closeTab: 'Cerrar pestaña',
    privacy: {
      title: 'Política de privacidad',
      updated:
        'Fecha de vigencia: 22 de septiembre de 2026. Última actualización: 29 de noviembre de 2026',
      intro:
        'Esta Política de privacidad explica cómo EDH Tournaments maneja la información personal cuando utilizas la plataforma. Es una descripción operativa de la aplicación actual y no constituye asesoría legal.',
      sections: [
        {
          title: '1. Responsable del tratamiento y contacto',
          paragraphs: [
            'El responsable del tratamiento es Jocsan Pérez Coto, ubicado en San José, Costa Rica. Para solicitudes o consultas de privacidad, escribe a jocsanperezcoto@gmail.com.',
          ],
        },
        {
          title: '2. Información que procesamos',
          paragraphs: [
            'Información de la cuenta. Cuando te registras con correo electrónico, EDH Tournaments procesa tu dirección de correo y nombre para mostrar. Supabase Auth gestiona la autenticación de contraseñas; la aplicación no recibe ni almacena hashes de contraseñas.',
            'Información de inicio de sesión con Google. Si eliges iniciar sesión con Google, Supabase Auth proporciona la autenticación mediante la información básica de identidad de OpenID Connect de Google. Puede incluir el nombre y correo facilitados por Google. EDH Tournaments utiliza esta información para crear o identificar tu cuenta y mostrar tu nombre. No solicitamos acceso a Gmail, Google Drive, contactos, calendarios ni otros datos de Google.',
            'Contenido de torneos. Los organizadores pueden proporcionar nombres de torneos, formatos, nombres de jugadores, rondas, asignaciones de mesa, puntuaciones, eliminaciones, clasificaciones e información opcional. Los torneos públicos pueden mostrar el contenido relevante mediante su enlace público.',
            'Perfil público. Si tienes una cuenta de jugador y activas «Perfil público» en Configuración, cualquier persona con el enlace /u/tu-apodo puede ver tu apodo, tu foto, la fecha en que creaste la cuenta y tus resultados, mazos y comandantes en torneos públicos. Está desactivado por defecto, puedes desactivarlo en cualquier momento y nunca muestra tu correo ni tu nombre.',
            'Almacenamiento técnico y analítica. La aplicación utiliza el almacenamiento local del navegador para el idioma elegido, datos locales de demostración cuando el backend alojado no está configurado, y datos de autenticación o sesión necesarios para Supabase Auth. En producción, Vercel Web Analytics registra de forma agregada y sin cookies de terceros las visitas, páginas vistas y datos técnicos de navegación para entender el uso del sitio.',
          ],
        },
        {
          title: '3. Por qué usamos la información',
          paragraphs: [
            'Usamos la información de la cuenta para autenticar usuarios, mantener su perfil de organizador y ofrecer recuperación de cuenta. Usamos el contenido de los torneos para operar las funciones de gestión y, cuando un organizador hace público un torneo, para mostrar su vista pública. Usamos el almacenamiento técnico estrictamente necesario para mantener la aplicación funcionando y conservar el idioma o sesión seleccionados, y las estadísticas agregadas para comprender el uso del sitio.',
          ],
        },
        {
          title: '4. Base legal y consentimiento',
          paragraphs: [
            'Procesamos información según sea necesario para prestar el servicio solicitado por la persona usuaria y, cuando corresponde, con base en su aceptación de los Términos y condiciones y esta Política de privacidad. Las cuentas nuevas registran la fecha y versión de esa aceptación. Puedes retirar el consentimiento o solicitar eliminación como se describe abajo; esto puede impedir el uso continuado de funciones que dependan de la cuenta.',
          ],
        },
        {
          title: '5. Proveedores de servicio y transferencias internacionales',
          paragraphs: [
            'Supabase proporciona los servicios de autenticación y base de datos para la aplicación de producción configurada. Google proporciona el servicio de identidad para iniciar sesión con Google cuando se utiliza esa opción. Google Fonts se carga para mostrar la tipografía del sitio. Vercel proporciona el alojamiento y Vercel Web Analytics para las estadísticas agregadas de visitas. Estos proveedores pueden procesar información en países distintos al tuyo.',
            'La información obtenida mediante inicio de sesión con Google se accede únicamente para autenticación básica, se utiliza solo para crear o identificar la cuenta, se almacena solo según sea necesario para el perfil y flujo de autenticación, y no se vende ni comparte para publicidad. Se elimina con la cuenta cuando corresponde, sujeto a los límites de conservación indicados abajo. Este uso está sujeto a la Política de datos de usuario de los servicios de API de Google, incluidos sus requisitos de uso limitado.',
          ],
        },
        {
          title: '6. Conservación y seguridad',
          paragraphs: [
            'Conservamos la información de cuentas y torneos mientras la cuenta o torneo relacionado permanezca activo y durante un período limitado posterior cuando sea razonablemente necesario para seguridad, prevención de fraude, atención de disputas u obligaciones legales. Aplicamos salvaguardas técnicas y organizativas razonables, pero ningún servicio en línea puede garantizar seguridad absoluta.',
          ],
        },
        {
          title: '7. Tus derechos y eliminación de cuenta',
          paragraphs: [
            'Sujeto a la ley aplicable, puedes solicitar acceso, corrección, actualización, eliminación o restricción de tu información personal, y retirar el consentimiento. Para solicitar la eliminación de tu cuenta y datos, escribe a jocsanperezcoto@gmail.com desde el correo de la cuenta con el asunto “Solicitud de eliminación de cuenta”. Podemos solicitar verificación de identidad antes de actuar. La eliminación puede retirar la cuenta y sus datos de torneos asociados; puede conservarse información limitada cuando sea necesaria para seguridad, prevención de fraude u obligaciones legales.',
          ],
        },
        {
          title: '8. Cookies, almacenamiento local y menores de edad',
          paragraphs: [
            'La aplicación no utiliza intencionalmente cookies no esenciales de publicidad ni cookies de terceros para la analítica. Vercel Web Analytics mide las visitas con datos agregados y sin cookies de terceros. Solo utiliza el almacenamiento local y las tecnologías de sesión descritas arriba, además del almacenamiento estrictamente necesario de proveedores para autenticación. No ofrecemos deliberadamente el servicio a menores de edad cuando la ley aplicable requiere consentimiento parental. Si crees que un menor proporcionó información personal sin autorización adecuada, contáctanos en jocsanperezcoto@gmail.com.',
          ],
        },
        {
          title: '9. Costa Rica y cambios a la política',
          paragraphs: [
            'Esta política busca leerse de forma coherente con los principios generales de la Ley N.º 8968 de Costa Rica sobre Protección de la Persona frente al Tratamiento de sus Datos Personales. No representa una garantía de cumplimiento legal ni asesoría legal. Podemos actualizar esta política para reflejar cambios al servicio o requisitos legales; la fecha de actualización aparecerá al inicio de esta página.',
          ],
        },
      ],
    },
    terms: {
      title: 'Términos y condiciones',
      updated: 'Fecha de vigencia y última actualización: 22 de septiembre de 2026',
      intro:
        'Estos Términos y condiciones rigen el uso de EDH Tournaments. Son una descripción operativa del servicio actual y no constituyen asesoría legal.',
      sections: [
        {
          title: '1. Servicio y parte responsable',
          paragraphs: [
            'EDH Tournaments es una plataforma para que organizadores creen torneos multijugador de TCG, administren participantes, rondas, resultados y clasificaciones, y opcionalmente compartan una vista pública del torneo. El servicio es operado por Jocsan Pérez Coto, disponible en jocsanperezcoto@gmail.com.',
          ],
        },
        {
          title: '2. Elegibilidad y cuentas',
          paragraphs: [
            'Debes proporcionar información precisa, mantener seguras las credenciales de tu cuenta y utilizar una dirección de correo que controles. Eres responsable de la actividad realizada mediante tu cuenta. Las personas usuarias existentes pueden iniciar sesión mediante el método de autenticación disponible para su cuenta. Crear una cuenta nueva exige aceptar estos Términos y la Política de privacidad.',
          ],
        },
        {
          title: '3. Uso aceptable',
          paragraphs: [
            'Puedes utilizar el servicio para organizar y seguir torneos legales de TCG. No debes intentar acceder a la cuenta de otra persona, interferir con el servicio, eludir controles de seguridad, enviar código malicioso, infringir derechos de terceros ni usar la plataforma para actividades ilegales, abusivas, engañosas o dañinas.',
          ],
        },
        {
          title: '4. Contenido de usuarios y torneos públicos',
          paragraphs: [
            'Sigues siendo responsable del contenido de torneos que envíes, incluidos nombres de participantes, puntuaciones, resultados e información opcional. Debes tener una base adecuada para proporcionar esa información. Si haces público un torneo, entiendes que su vista pública puede exponer los detalles destinados a participantes y espectadores. No publiques información personal sensible mediante los campos del torneo.',
          ],
        },
        {
          title: '5. Propiedad intelectual',
          paragraphs: [
            'El software, la marca y el diseño de la plataforma siguen siendo propiedad de sus respectivos titulares. Conservas los derechos sobre el contenido que envías y otorgas al servicio el permiso limitado necesario para almacenar, mostrar y procesar ese contenido para operar la plataforma y su vista pública de torneos.',
          ],
        },
        {
          title: '6. Contenido de fans no oficial',
          paragraphs: [
            'EDH Tournaments es contenido de fans no oficial permitido conforme a la Política de contenido de fans. No está aprobado ni respaldado por Wizards. Partes de los materiales utilizados son propiedad de Wizards of the Coast. © Wizards of the Coast LLC.',
            'EDH Tournaments es una plataforma comunitaria independiente de torneos. Los organizadores son responsables de obtener los permisos requeridos para sus torneos y no deben presentar un torneo como oficial, patrocinado o aprobado por Wizards salvo que estén autorizados.',
          ],
        },
        {
          title: '7. Disponibilidad, cambios y terceros',
          paragraphs: [
            'Podemos mantener, modificar, suspender o descontinuar partes del servicio cuando sea razonablemente necesario. No prometemos disponibilidad ininterrumpida ni libre de errores. La autenticación y la infraestructura pueden depender de servicios de terceros, incluidos Supabase, inicio de sesión con Google y Vercel, cada uno sujeto a sus propios términos y prácticas de privacidad.',
          ],
        },
        {
          title: '8. Suspensión, cancelación y eliminación',
          paragraphs: [
            'Podemos suspender o retirar el acceso cuando sea razonablemente necesario para proteger el servicio, sus usuarios o derechos legales. Puedes dejar de usar el servicio en cualquier momento. Para solicitar la eliminación de tu cuenta y datos personales relacionados, sigue el proceso de la Política de privacidad contactando a jocsanperezcoto@gmail.com; puede requerirse verificación de identidad.',
          ],
        },
        {
          title: '9. Responsabilidad',
          paragraphs: [
            'En la medida permitida por la ley aplicable, el servicio se proporciona según disponibilidad. No garantizamos resultados de torneos, disponibilidad de datos, compatibilidad ni acceso ininterrumpido. Nada de estos Términos excluye responsabilidad que legalmente no pueda excluirse.',
          ],
        },
        {
          title: '10. Cambios, ley aplicable y contacto',
          paragraphs: [
            'Podemos actualizar estos Términos cuando cambie el servicio o los requisitos aplicables. La fecha de vigencia se mostrará al inicio de esta página. La ley aplicable y jurisdicción deben ser confirmadas por Jocsan Pérez Coto con un profesional legal calificado. Las preguntas sobre estos Términos pueden enviarse a jocsanperezcoto@gmail.com.',
          ],
        },
      ],
    },
  },
  myData: {
    title: 'Mis datos en EDH Tournaments',
    generated: 'Generado el {{date}}',
    back: 'Volver a Configuración',
    print: 'Guardar como PDF',
    failed: 'No se pudieron cargar tus datos. Recarga la página para intentarlo de nuevo.',
    footer:
      'Incluye lo que EDH Tournaments guarda de tu cuenta. Para corregir algo, usa Perfil o escríbenos desde Acerca de.',
    account: {
      title: 'Cuenta',
      nickname: 'Apodo',
      name: 'Nombre',
      email: 'Correo',
      role: 'Tipo de cuenta',
      signIn: 'Inicio de sesión',
      createdAt: 'Cuenta creada',
      terms: 'Términos aceptados',
      privacy: 'Privacidad aceptada',
      publicProfile: 'Perfil público',
    },
    values: {
      role: {
        player: 'Jugador',
        organizer: 'Organizador',
        admin: 'Administrador',
        super_admin: 'Superadministrador',
      },
      provider: { email: 'Correo y contraseña', google: 'Google' },
      visibility: { public: 'Activado', private: 'Desactivado' },
      status: { activo: 'Activo', finalizado: 'Finalizado' },
    },
    decks: {
      title: 'Mazos',
      name: 'Nombre',
      commander: 'Comandante',
      link: 'Enlace',
      empty: 'No tienes mazos guardados.',
    },
    played: {
      title: 'Torneos jugados',
      tournament: 'Torneo',
      registeredAs: 'Inscrito como',
      position: 'Puesto',
      positionValue: '#{{position}} de {{count}}',
      inProgress: 'En juego',
      record: 'V-E-D',
      recordValue: '{{wins}}-{{draws}}-{{losses}}',
      empty: 'Todavía no te has inscrito en torneos.',
    },
    organized: {
      title: 'Torneos organizados',
      tournament: 'Torneo',
      status: 'Estado',
      players: 'Jugadores',
      rounds: 'Rondas',
      roundsValue: '{{completed}} de {{planned}}',
      empty: 'Todavía no has creado torneos.',
    },
  },
  profile: {
    title: 'Mi perfil',
    shortTitle: 'Perfil',
    avatar: 'Foto de perfil',
    nameHelp: 'Privado: solo lo ves tú.',
    changeAvatar: 'Cambiar foto',
    removeAvatar: 'Quitar foto',
    cropAvatarTitle: 'Ajustar foto',
    cropAvatarDescription: 'Encuadra tu foto antes de guardarla.',
    cropAvatarHelp: 'Arrastra el círculo para moverlo y usa el control para cambiar su tamaño.',
    zoom: 'Zoom',
    cropSize: 'Tamaño del recorte',
    usePhoto: 'Usar foto',
    savePhoto: 'Guardar foto',
    avatarSaved: 'Foto de perfil actualizada.',
    passwordTitle: 'Contraseña',
    currentPassword: 'Contraseña actual',
    newPassword: 'Nueva contraseña',
    confirmNewPassword: 'Confirmar nueva contraseña',
    changePassword: 'Cambiar contraseña',
    changingPassword: 'Cambiando…',
    passwordUpdated: 'Contraseña actualizada.',
    passwordFailed: 'No se pudo cambiar la contraseña.',
    passwordTooShort: 'La nueva contraseña debe tener al menos 8 caracteres.',
    passwordsMismatch: 'Las contraseñas nuevas no coinciden.',
    googlePasswordDescription:
      'Inicias sesión con Google. Tu contraseña se administra desde tu Cuenta de Google.',
    deleteTitle: 'Eliminar cuenta',
    publicProfileTitle: 'Perfil público',
    publicProfileOffHelp: 'Privado: solo tú ves tus estadísticas.',
    publicProfileOnHelp: 'Público: cualquiera con el enlace ve tus estadísticas.',
    publicProfileNote:
      'Muestra tu apodo, tu foto, tus resultados y comandantes en torneos públicos. Nunca tu correo ni tu nombre.',
    publicProfileOn: 'Tu perfil ahora es público.',
    publicProfileOff: 'Tu perfil ahora es privado.',
    publicProfileFailed: 'No se pudo cambiar la visibilidad del perfil. Inténtalo de nuevo.',
    viewPublicProfile: 'Ver mi perfil',
    deleteDescription:
      'Esta acción no se puede deshacer. Si tienes torneos, primero debes eliminarlos; la transferencia aún no está disponible.',
    deleteAction: 'Eliminar cuenta',
    deleteConfirm:
      'Se eliminarán tu cuenta y el acceso a tus datos. Esta acción no se puede deshacer.',
    deleteKeyword: 'ELIMINAR',
    deleteTypeConfirmStart: 'Escribe',
    deleteTypeConfirmEnd: 'para confirmar',
    deleting: 'Eliminando…',
    deleteFailed: 'No se pudo eliminar la cuenta.',
    avatarHelp: 'JPG, PNG o WebP de hasta 2 MB.',
    avatarInvalid: 'Elige una imagen JPG, PNG o WebP de hasta 2 MB.',
    role: 'Rol de cuenta',
    roles: {
      player: 'Jugador',
      organizer: 'Organizador',
      admin: 'Administrador',
      super_admin: 'Superadministrador',
    },
    saved: 'Perfil actualizado.',
    saveFailed: 'No se pudo actualizar el perfil.',
    saving: 'Guardando…',
  },
};
