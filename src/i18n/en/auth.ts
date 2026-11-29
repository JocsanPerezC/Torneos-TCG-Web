// Cuenta: registro e inicio de sesión, consentimiento, documentos legales y perfil. Textos en inglés: mantén las mismas claves en src/i18n/es/auth.ts.
export const auth = {
  auth: {
    errors: {
      required: 'This field is required.',
      nameTooLong: 'Your name can be up to 80 characters long.',
      emailInvalid: 'Enter a valid email, for example name@gmail.com.',
      emailTaken: 'An account with this email already exists. Sign in or reset your password.',
      passwordShort: 'Your password must be at least 8 characters long.',
      passwordLong: 'Your password can be up to 128 characters long.',
      invalidCredentials: 'The email or password is incorrect.',
      tooManyAttempts: 'Too many attempts in a row. Wait a moment and try again.',
      registrationUnavailable:
        'We could not complete registration. If you already have an account, sign in or reset your password.',
      captchaRequired: 'Complete the security check to continue.',
      captchaFailed: 'We could not validate the security check. Please try again.',
      emailNotConfirmed: 'Confirm your email with the link we sent you before signing in.',
    },
    emailPlaceholder: 'email@gmail.com',
    login: 'Sign in',
    register: 'Create your account',
    recovery: 'Recover your password',
    reset: 'Create a new password',
    confirmPassword: 'Confirm password',
    newPassword: 'New password',
    yourName: 'Your name',
    yourNickname: 'What people call you at the table',
    nicknameHelp: 'This is what others see in tournaments and standings. Your name stays private.',
    nicknameTaken: 'That nickname is already taken. Try another one.',
    nicknameInvalid: 'Your nickname must be 2 to 24 characters long.',
    nicknameStepTitle: 'Choose your nickname',
    continue: 'Continue',
    sendInstructions: 'Send instructions',
    updatePassword: 'Update password',
    processing: 'Processing…',
    noAccount: 'Don’t have an account? Sign up',
    backToLogin: 'Back to sign in',
    forgotPassword: 'Forgot my password',
    hidePassword: 'Hide password',
    showPassword: 'Show password',
    localMode: 'Configure Supabase to enable real access; demo mode does not require an account.',
    passwordsMismatch: 'Passwords do not match.',
    recoverySent: 'Check your email to continue with recovery.',
    recoveryLinkOpened: 'The link is already open',
    recoveryLinkOpenedDescription:
      'Continue in the tab that opened from the email. This one can no longer be used to change the password.',
    closeTabHelp: 'If the browser does not close this tab, close it manually.',
    resetPasswordDescription: 'Enter and confirm the new password for your account.',
    passwordReset: 'Your password was updated successfully.',
    passwordResetDescription: 'Signing you in…',
    invalidResetLink: 'This link is no longer valid or has expired. Request a new one to continue.',
    requestNewLink: 'Request a new link',
    operationFailed: 'The operation could not be completed.',
    confirming: 'Confirming your account…',
    confirmed: 'Account confirmed!',
    reviewConfirmation: 'Review the confirmation',
    confirmedDescription:
      'You can now close this tab and return to the original window. You will enter the dashboard automatically.',
    confirmationDescription:
      'We are validating the link. Please wait a moment or open the email link again.',
    closeTab: 'Close tab',
    googleUnavailable: 'Supabase is not configured for Google sign-in.',
    googleFailed: 'Google sign-in could not be started.',
    continueWith: 'or continue with',
    redirectingGoogle: 'Redirecting to Google…',
    signInGoogle: 'Sign in with Google',
    continueGoogle: 'Continue with Google',
    legalAgreement: 'I have read and agree to the',
    legalAgreementConnector: ' and ',
    terms: 'Terms & Conditions',
    privacy: 'Privacy Policy',
    legalAgreementSuffix: '.',
    legalConsentRequired:
      'You must accept the Terms & Conditions and Privacy Policy to create an account.',
    roleQuestion: 'How will you use the platform?',
    roleHelp: 'Your role defines your account experience.',
    invitationPlayerTitle: 'Your account will be a player account',
    invitationPlayerHelp: 'This invitation will be linked to a player account.',
    roleSaveFailed: 'Your role could not be saved. Please try again.',
    rolePlayer: 'Player',
    rolePlayerDescription: 'Join tournaments and review your tables and history.',
    roleOrganizer: 'Organizer',
    roleOrganizerDescription: 'Create tournaments, manage participants, and share invitations.',
  },
  legalConsent: {
    title: 'Accept legal documents',
    description: 'Before using your new account, review and accept the following documents.',
    required: 'You must accept the Terms & Conditions and Privacy Policy to continue.',
    saveFailed: 'We could not save your acceptance. Please try again.',
    saving: 'Saving…',
  },
  legal: {
    closeTab: 'Close tab',
    privacy: {
      title: 'Privacy Policy',
      updated: 'Effective date: September 22, 2026. Last updated: November 29, 2026',
      intro:
        'This Privacy Policy explains how EDH Tournaments handles personal information when you use the platform. It is an operational description of the current application and is not legal advice.',
      sections: [
        {
          title: '1. Data controller and contact',
          paragraphs: [
            'The data controller is Jocsan Pérez Coto, located in San José, Costa Rica. For privacy requests or questions, contact jocsanperezcoto@gmail.com.',
          ],
        },
        {
          title: '2. Information we process',
          paragraphs: [
            'Account information. When you register with email, EDH Tournaments processes your email address and display name. Password authentication is handled by Supabase Auth; the application does not receive or store password hashes.',
            'Google Sign-In information. When you choose Google Sign-In, authentication is provided through Supabase Auth using Google’s basic OpenID Connect identity information. This may include the name and email address supplied by Google. EDH Tournaments uses the information to create or identify your account and display your name. We do not request access to Gmail, Google Drive, contacts, calendars, or other Google data.',
            'Tournament content. Organizers may provide tournament names, formats, player names, rounds, table assignments, scores, kills, standings, and optional tournament information. Public tournaments can make the relevant tournament content available through their public link.',
            'Public profile. If you have a player account and turn on “Public profile” in Settings, anyone with the /u/your-nickname link can see your nickname, photo, the date you created your account, and your results, decks, and commanders in public tournaments. It is off by default, you can turn it off at any time, and it never shows your email or name.',
            'Technical storage and analytics. The application uses browser local storage for the selected language, local demo data when the hosted backend is not configured, and authentication or session data required by Supabase Auth. In production, Vercel Web Analytics records aggregated, third-party-cookie-free visits, page views, and technical navigation data to understand how the site is used.',
          ],
        },
        {
          title: '3. Why we use information',
          paragraphs: [
            'We use account information to authenticate users, maintain their organizer profile, and provide account recovery. We use tournament content to operate the tournament-management features and, when an organizer makes a tournament public, to provide its public view. We use strictly necessary technical storage to keep the application working and to maintain the selected language or session, and aggregated statistics to understand how the site is used.',
          ],
        },
        {
          title: '4. Legal basis and consent',
          paragraphs: [
            'We process information as needed to provide the service requested by the user and, where required, based on the user’s acceptance of the Terms & Conditions and this Privacy Policy. New accounts record the date and version of that acceptance. Users may withdraw consent or request deletion as described below; this may prevent continued use of account-dependent features.',
          ],
        },
        {
          title: '5. Service providers and international transfers',
          paragraphs: [
            'Supabase provides authentication and database services for the configured production application. Google provides the Google Sign-In identity service when that option is used. Google Fonts is loaded to display the site typeface. Vercel provides hosting and Vercel Web Analytics for aggregated visit statistics. These providers may process information in countries other than your own.',
            'Information obtained through Google Sign-In is accessed only for basic authentication, used only to create or identify the account, stored only as needed for the account profile and authentication flow, and is not sold or shared for advertising. It is deleted with the account where applicable, subject to the retention limits below. This use is subject to the Google API Services User Data Policy, including its Limited Use requirements.',
          ],
        },
        {
          title: '6. Retention and security',
          paragraphs: [
            'We retain account and tournament information while the account or related tournament remains active, and for a limited period afterward when reasonably necessary for security, fraud prevention, dispute handling, or legal obligations. We use reasonable technical and organizational safeguards, but no online service can guarantee absolute security.',
          ],
        },
        {
          title: '7. Your rights and account deletion',
          paragraphs: [
            'Subject to applicable law, you may request access, correction, updating, deletion, or restriction of your personal information, and may withdraw consent. To request account and data deletion, email jocsanperezcoto@gmail.com from the account email address with the subject “Account deletion request.” We may request identity verification before acting. Deletion may remove the account and its associated tournament data; limited information may be retained where necessary for security, fraud prevention, or legal obligations.',
          ],
        },
        {
          title: '8. Cookies, local storage, and children',
          paragraphs: [
            'The application does not intentionally use non-essential advertising cookies or third-party cookies for analytics. Vercel Web Analytics measures visits with aggregated data and without third-party cookies. It uses only the local storage and session technologies described above, plus any strictly necessary provider storage for authentication. We do not knowingly offer the service to children where parental consent is required by applicable law. If you believe a child has provided personal information without appropriate authorization, contact us at jocsanperezcoto@gmail.com.',
          ],
        },
        {
          title: '9. Costa Rica and policy changes',
          paragraphs: [
            'This policy is intended to be read consistently with the general principles of Costa Rica’s Law No. 8968 on the Protection of the Person with Regard to the Processing of Personal Data. It does not represent a guarantee of legal compliance or legal advice. We may update this policy to reflect changes to the service or legal requirements; the updated date will appear at the top of this page.',
          ],
        },
      ],
    },
    terms: {
      title: 'Terms & Conditions',
      updated: 'Effective date and last updated: September 22, 2026',
      intro:
        'These Terms & Conditions govern use of EDH Tournaments. They are an operational description of the current service and are not legal advice.',
      sections: [
        {
          title: '1. Service and responsible party',
          paragraphs: [
            'EDH Tournaments is a platform for organizers to create multiplayer TCG tournaments, manage participants, rounds, results, and standings, and optionally share a public tournament view. The service is operated by Jocsan Pérez Coto, reachable at jocsanperezcoto@gmail.com.',
          ],
        },
        {
          title: '2. Eligibility and accounts',
          paragraphs: [
            'You must provide accurate information, keep your account credentials secure, and use an email address you control. You are responsible for activity performed through your account. Existing users may sign in through the authentication method available for their account. New account creation requires acceptance of these Terms and the Privacy Policy.',
          ],
        },
        {
          title: '3. Acceptable use',
          paragraphs: [
            'You may use the service to organize and follow lawful TCG tournaments. You must not attempt to access another person’s account, interfere with the service, bypass security controls, submit malicious code, infringe others’ rights, or use the platform for unlawful, abusive, deceptive, or harmful activity.',
          ],
        },
        {
          title: '4. User content and public tournaments',
          paragraphs: [
            'You remain responsible for tournament content you submit, including participant names, scores, results, and optional information. You must have an appropriate basis to provide that information. If you make a tournament public, you understand that its public view can expose the tournament details intended for participants and spectators. Do not publish sensitive personal information through tournament fields.',
          ],
        },
        {
          title: '5. Intellectual property',
          paragraphs: [
            'The platform’s software, branding, and design remain the property of their respective owners. You retain rights in the content you submit, while granting the service the limited permission necessary to store, display, and process that content to operate the platform and its public tournament view.',
          ],
        },
        {
          title: '6. Unofficial Fan Content',
          paragraphs: [
            'EDH Tournaments is unofficial Fan Content permitted under the Fan Content Policy. Not approved or endorsed by Wizards. Portions of the materials used are property of Wizards of the Coast. © Wizards of the Coast LLC.',
            'EDH Tournaments is an independent community tournament platform. Organizers are responsible for obtaining any permissions required for their tournaments and must not represent a tournament as official, sponsored, or approved by Wizards unless they are authorized to do so.',
          ],
        },
        {
          title: '7. Availability, changes, and third parties',
          paragraphs: [
            'We may maintain, modify, suspend, or discontinue parts of the service when reasonably necessary. We do not promise uninterrupted or error-free availability. Authentication and infrastructure may rely on third-party services, including Supabase, Google Sign-In, and Vercel, each governed by its own terms and privacy practices.',
          ],
        },
        {
          title: '8. Suspension, cancellation, and deletion',
          paragraphs: [
            'We may suspend or remove access where reasonably necessary to protect the service, users, or legal rights. You may stop using the service at any time. To request deletion of your account and related personal data, follow the process in the Privacy Policy by contacting jocsanperezcoto@gmail.com; identity verification may be required.',
          ],
        },
        {
          title: '9. Liability',
          paragraphs: [
            'To the extent permitted by applicable law, the service is provided on an “as available” basis. We do not guarantee tournament outcomes, data availability, compatibility, or uninterrupted access. Nothing in these Terms excludes liability that cannot legally be excluded.',
          ],
        },
        {
          title: '10. Changes, governing law, and contact',
          paragraphs: [
            'We may update these Terms when the service or applicable requirements change. The effective date will be shown at the top of this page. Applicable law and venue should be confirmed by Jocsan Pérez Coto with a qualified legal professional. Questions about these Terms can be sent to jocsanperezcoto@gmail.com.',
          ],
        },
      ],
    },
  },
  myData: {
    title: 'My data on EDH Tournaments',
    generated: 'Generated on {{date}}',
    back: 'Back to Settings',
    print: 'Save as PDF',
    failed: "Couldn't load your data. Reload the page to try again.",
    footer:
      'This is what EDH Tournaments stores about your account. To fix something, use Profile or contact us from About.',
    account: {
      title: 'Account',
      nickname: 'Nickname',
      name: 'Name',
      email: 'Email',
      role: 'Account type',
      signIn: 'Sign-in method',
      createdAt: 'Account created',
      terms: 'Terms accepted',
      privacy: 'Privacy accepted',
      publicProfile: 'Public profile',
    },
    values: {
      role: {
        player: 'Player',
        organizer: 'Organizer',
        admin: 'Admin',
        super_admin: 'Super admin',
      },
      provider: { email: 'Email and password', google: 'Google' },
      visibility: { public: 'On', private: 'Off' },
      status: { activo: 'Active', finalizado: 'Finished' },
    },
    decks: {
      title: 'Decks',
      name: 'Name',
      commander: 'Commander',
      link: 'Link',
      empty: 'You have no saved decks.',
    },
    played: {
      title: 'Tournaments played',
      tournament: 'Tournament',
      registeredAs: 'Registered as',
      position: 'Place',
      positionValue: '#{{position}} of {{count}}',
      inProgress: 'In progress',
      record: 'W-D-L',
      recordValue: '{{wins}}-{{draws}}-{{losses}}',
      empty: 'You have not joined any tournaments yet.',
    },
    organized: {
      title: 'Tournaments organized',
      tournament: 'Tournament',
      status: 'Status',
      players: 'Players',
      rounds: 'Rounds',
      roundsValue: '{{completed}} of {{planned}}',
      empty: 'You have not created any tournaments yet.',
    },
  },
  profile: {
    title: 'My profile',
    shortTitle: 'Profile',
    avatar: 'Profile photo',
    nameHelp: 'Private: only you can see it.',
    changeAvatar: 'Change photo',
    removeAvatar: 'Remove photo',
    cropAvatarTitle: 'Adjust photo',
    cropAvatarDescription: 'Frame your photo before saving it.',
    cropAvatarHelp: 'Drag the circle to move it and use the control to change its size.',
    zoom: 'Zoom',
    cropSize: 'Crop size',
    usePhoto: 'Use photo',
    savePhoto: 'Save photo',
    avatarSaved: 'Profile photo updated.',
    passwordTitle: 'Password',
    currentPassword: 'Current password',
    newPassword: 'New password',
    confirmNewPassword: 'Confirm new password',
    changePassword: 'Change password',
    changingPassword: 'Changing…',
    passwordUpdated: 'Password updated.',
    passwordFailed: 'The password could not be changed.',
    passwordTooShort: 'The new password must contain at least 8 characters.',
    passwordsMismatch: 'The new passwords do not match.',
    googlePasswordDescription:
      'You sign in with Google. Your password is managed in your Google Account.',
    deleteTitle: 'Delete account',
    publicProfileTitle: 'Public profile',
    publicProfileOffHelp: 'Private: only you see your stats.',
    publicProfileOnHelp: 'Public: anyone with the link sees your stats.',
    publicProfileNote:
      'Shows your nickname, photo, results and commanders in public tournaments. Never your email or name.',
    publicProfileOn: 'Your profile is now public.',
    publicProfileOff: 'Your profile is now private.',
    publicProfileFailed: "Couldn't change your profile visibility. Please try again.",
    viewPublicProfile: 'View my profile',
    deleteDescription:
      'This action cannot be undone. If you own tournaments, delete them first; transferring them is not available yet.',
    deleteAction: 'Delete account',
    deleteConfirm:
      'Your account and access to your data will be deleted. This action cannot be undone.',
    deleteKeyword: 'DELETE',
    deleteTypeConfirmStart: 'Type',
    deleteTypeConfirmEnd: 'to confirm',
    deleting: 'Deleting…',
    deleteFailed: 'The account could not be deleted.',
    avatarHelp: 'JPG, PNG, or WebP up to 2 MB.',
    avatarInvalid: 'Choose a JPG, PNG, or WebP image up to 2 MB.',
    role: 'Account role',
    roles: {
      player: 'Player',
      organizer: 'Organizer',
      admin: 'Administrator',
      super_admin: 'Super administrator',
    },
    saved: 'Profile updated.',
    saveFailed: 'The profile could not be updated.',
    saving: 'Saving…',
  },
};
