import type { LanguageCode } from '../types';

export const PWA_INSTALL_COPY: Record<
  LanguageCode,
  { installApp: string; dismissInstall: string }
> = {
  en: { installApp: 'Install App', dismissInstall: 'Dismiss install prompt' },
  fa: { installApp: 'نصب برنامه', dismissInstall: 'بستن پیشنهاد نصب' },
  ar: { installApp: 'تثبيت التطبيق', dismissInstall: 'إخفاء زر التثبيت' },
  ur: { installApp: 'ایپ انسٹال کریں', dismissInstall: 'انسٹال بٹن چھپائیں' },
  tr: { installApp: 'Uygulamayı Yükle', dismissInstall: 'Yükleme önerisini kapat' },
  de: { installApp: 'App installieren', dismissInstall: 'Installationshinweis schließen' },
  fr: { installApp: 'Installer l’app', dismissInstall: 'Fermer la suggestion' },
  es: { installApp: 'Instalar app', dismissInstall: 'Ocultar instalación' },
  pt: { installApp: 'Instalar app', dismissInstall: 'Dispensar instalação' },
  it: { installApp: 'Installa app', dismissInstall: 'Chiudi suggerimento' },
  ru: { installApp: 'Установить', dismissInstall: 'Скрыть кнопку установки' },
  zh: { installApp: '安装应用', dismissInstall: '关闭安装提示' },
  ja: { installApp: 'アプリをインストール', dismissInstall: 'インストール案内を閉じる' },
  ko: { installApp: '앱 설치', dismissInstall: '설치 안내 닫기' },
  hi: { installApp: 'ऐप इंस्टॉल करें', dismissInstall: 'इंस्टॉल सुझाव बंद करें' },
};
