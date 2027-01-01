export interface AuthErrorDetails {
  code: string;
  message: string;
  isUnauthorizedDomain: boolean;
  shouldTryRedirect: boolean;
}

export function mapFirebaseAuthError(error: unknown): AuthErrorDetails {
  const code =
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    typeof (error as { code: unknown }).code === 'string'
      ? (error as { code: string }).code
      : 'unknown';

  const currentHost =
    typeof window !== 'undefined' ? window.location.hostname : 'your-domain.netlify.app';

  switch (code) {
    case 'auth/unauthorized-domain':
      return {
        code,
        isUnauthorizedDomain: true,
        shouldTryRedirect: false,
        message: `এই ওয়েবসাইট ডোমেইনটি (${currentHost}) এখনো Firebase-এ অনুমোদিত নয়। নিচের ধাপ অনুযায়ী ডোমেইনটি Authorized domains-এ যোগ করলেই লগইন চালু হবে।`,
      };

    case 'auth/popup-blocked':
      return {
        code,
        isUnauthorizedDomain: false,
        shouldTryRedirect: true,
        message:
          'ব্রাউজার লগইন পপআপটি ব্লক করেছে। নিচের "বিকল্প পদ্ধতিতে লগইন (Redirect)" বাটনে ট্যাপ করুন।',
      };

    case 'auth/operation-not-supported-in-this-environment':
      return {
        code,
        isUnauthorizedDomain: false,
        shouldTryRedirect: true,
        message:
          'এই ব্রাউজার মোডে পপআপ সাপোর্ট করছে না। নিচের "বিকল্প পদ্ধতিতে লগইন (Redirect)" বাটনটি ব্যবহার করুন।',
      };

    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return {
        code,
        isUnauthorizedDomain: false,
        shouldTryRedirect: false,
        message: 'লগইন সম্পন্ন হওয়ার আগেই পপআপটি বন্ধ হয়ে গেছে। আবার চেষ্টা করুন।',
      };

    case 'auth/network-request-failed':
      return {
        code,
        isUnauthorizedDomain: false,
        shouldTryRedirect: false,
        message: 'ইন্টারনেট সংযোগে সমস্যা হয়েছে। নেটওয়ার্ক চেক করে আবার চেষ্টা করুন।',
      };

    case 'auth/operation-not-allowed':
      return {
        code,
        isUnauthorizedDomain: false,
        shouldTryRedirect: false,
        message:
          'Firebase Console-এ Google Sign-In প্রোভাইডারটি এখনো চালু করা হয়নি। Authentication → Sign-in method থেকে Google চালু করুন।',
      };

    case 'auth/web-storage-unsupported':
      return {
        code,
        isUnauthorizedDomain: false,
        shouldTryRedirect: false,
        message:
          'এই ব্রাউজারে Cookies/Storage বন্ধ আছে। Chrome সেটিংসে Cookies চালু করুন অথবা সাধারণ ব্রাউজার ট্যাবে ওপেন করুন।',
      };

    case 'auth/too-many-requests':
      return {
        code,
        isUnauthorizedDomain: false,
        shouldTryRedirect: false,
        message: 'অল্প সময়ে অনেকবার চেষ্টা করা হয়েছে। কিছুক্ষণ পর আবার চেষ্টা করুন।',
      };

    case 'auth/user-disabled':
      return {
        code,
        isUnauthorizedDomain: false,
        shouldTryRedirect: false,
        message: 'এই অ্যাকাউন্টটি নিষ্ক্রিয় করা হয়েছে।',
      };

    default:
      return {
        code,
        isUnauthorizedDomain: false,
        shouldTryRedirect: false,
        message: `লগইন সম্পন্ন করা যায়নি (${code})। অনুগ্রহ করে আবার চেষ্টা করুন বা নিচের বিকল্প লগইন পদ্ধতি ব্যবহার করুন।`,
      };
  }
}

export function isRunningInIframe(): boolean {
  try {
    return typeof window !== 'undefined' && window.self !== window.top;
  } catch {
    return true;
  }
}
