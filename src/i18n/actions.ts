import type { LanguageCode } from '../types';

export interface ActionCopy {
  copySafeReply: string;
  safeReplyCopied: string;
  printReport: string;
  reportHeading: string;
  checkedItemLabel: string;
  timestampLabel: string;
  safeReplyTemplate: string;
  qrDecoding: string;
  noMatchingHistory: string;
  resetFilters: string;
  confirmClear: string;
  clearHistory: string;
}

export const ACTION_COPY: Record<LanguageCode, ActionCopy> = {
  en: {
    copySafeReply: 'Copy Safe Reply',
    safeReplyCopied: 'Safe Reply Copied',
    printReport: 'Print / Save PDF Report',
    reportHeading: 'Pre-Action Safety Assessment Report',
    checkedItemLabel: 'Checked item',
    timestampLabel: 'Date & time',
    safeReplyTemplate:
      'Hello, thank you for reaching out. For security reasons, I do not click links, share verification codes, or approve payments directly from unsolicited messages. I will confirm this request independently through your official website or published phone number. Thank you for your patience.',
    qrDecoding: 'Decoding QR image locally with HTML5 canvas…',
    noMatchingHistory: 'No saved checks match your search or selected verdict filter.',
    resetFilters: 'Reset filters',
    confirmClear: 'Confirm clear?',
    clearHistory: 'Clear History',
  },
  fa: {
    copySafeReply: 'کپی پاسخ امن',
    safeReplyCopied: 'پاسخ امن کپی شد',
    printReport: 'چاپ / ذخیره گزارش PDF',
    reportHeading: 'گزارش ارزیابی ایمنی پیش از اقدام',
    checkedItemLabel: 'مورد بررسی‌شده',
    timestampLabel: 'تاریخ و زمان',
    safeReplyTemplate:
      'سلام، ممنون از پیام شما. به دلایل امنیتی، روی لینک‌ها کلیک نمی‌کنم، کد تایید ارسال نمی‌کنم و پرداختی را مستقیماً از طریق پیام‌های دریافتی انجام نمی‌دهم. لطفاً اجازه دهید این درخواست را به‌صورت مستقل از طریق وب‌سایت رسمی یا شماره تلفن رسمی شما بررسی و تایید کنم. سپاس از شکیبایی شما.',
    qrDecoding: 'در حال خواندن محلی تصویر QR…',
    noMatchingHistory: 'هیچ مورد ذخیره‌شده‌ای با جستجو یا فیلتر وضعیت انتخاب‌شده مطابقت ندارد.',
    resetFilters: 'بازنشانی فیلترها',
    confirmClear: 'تایید پاک‌سازی؟',
    clearHistory: 'پاک کردن تاریخچه',
  },
  ar: {
    copySafeReply: 'نسخ رد آمن',
    safeReplyCopied: 'تم نسخ الرد الآمن',
    printReport: 'طباعة / حفظ تقرير PDF',
    reportHeading: 'تقرير تقييم الأمان قبل الإجراء',
    checkedItemLabel: 'العنصر المفحوص',
    timestampLabel: 'التاريخ والوقت',
    safeReplyTemplate:
      'مرحباً، شكراً لتواصلكم. لأسباب أمنية، لا أقوم بالنقر على الروابط أو مشاركة رموز التحقق أو تنفيذ المدفوعات مباشرة عبر الرسائل الواردة. سأقوم بالتحقق من هذا الطلب بشكل مستقل عبر موقعكم الرسمي أو رقم هاتفكم المعتمد. شكراً لتفهمكم.',
    qrDecoding: 'جارٍ فك ترميز صورة QR محلياً…',
    noMatchingHistory: 'لا توجد فحوصات محفوظة تطابق بحثك أو الفلتر المحدد.',
    resetFilters: 'إعادة ضبط الفلاتر',
    confirmClear: 'تأكيد المسح؟',
    clearHistory: 'مسح السجل',
  },
  ur: {
    copySafeReply: 'محفوظ جواب کاپی کریں',
    safeReplyCopied: 'محفوظ جواب کاپی ہو گیا',
    printReport: 'رپورٹ پرنٹ / PDF محفوظ کریں',
    reportHeading: 'عمل سے پہلے حفاظتی جائزہ رپورٹ',
    checkedItemLabel: 'جانچا گیا مواد',
    timestampLabel: 'تاریخ اور وقت',
    safeReplyTemplate:
      'السلام علیکم، رابطہ کرنے کا شکریہ۔ حفاظتی وجوہات کی بنا پر میں موصول ہونے والے پیغامات سے براہ راست لنکس پر کلک نہیں کرتا، تصدیقی کوڈ شیئر نہیں کرتا اور نہ ہی ادائیگی کی منظوری دیتا ہوں۔ میں اس درخواست کی آزادانہ طور پر آپ کی سرکاری ویب سائٹ یا تصدیق شدہ فون نمبر کے ذریعے تصدیق کروں گا۔ تعاون کا شکریہ۔',
    qrDecoding: 'مقامی طور پر QR تصویر پڑھی جا رہی ہے…',
    noMatchingHistory: 'آپ کی تلاش یا منتخب فلٹر کے مطابق کوئی محفوظ جانچ نہیں ملی۔',
    resetFilters: 'فلٹر صاف کریں',
    confirmClear: 'صفائی کی تصدیق؟',
    clearHistory: 'تاریخ صاف کریں',
  },
  tr: {
    copySafeReply: 'Güvenli Yanıtı Kopyala',
    safeReplyCopied: 'Güvenli Yanıt Kopyalandı',
    printReport: 'Yazdır / PDF Raporu Kaydet',
    reportHeading: 'İşlem Öncesi Güvenlik Değerlendirme Raporu',
    checkedItemLabel: 'Kontrol edilen öğe',
    timestampLabel: 'Tarih ve saat',
    safeReplyTemplate:
      'Merhaba, ulaştığınız için teşekkürler. Güvenlik nedeniyle gelen mesajlar üzerinden doğrudan bağlantılara tıklamıyor, doğrulama kodu paylaşmıyor veya ödeme onaylamıyorum. Bu talebi resmi web siteniz veya yayınlanan telefon numaranız üzerinden bağımsız olarak doğrulayacağım. Anlayışınız için teşekkür ederim.',
    qrDecoding: 'QR görseli yerel olarak çözümleniyor…',
    noMatchingHistory: 'Aramanızla veya seçili durum filtresiyle eşleşen kayıt bulunamadı.',
    resetFilters: 'Filtreleri sıfırla',
    confirmClear: 'Temizlemeyi onayla?',
    clearHistory: 'Geçmişi Temizle',
  },
  de: {
    copySafeReply: 'Sichere Antwort kopieren',
    safeReplyCopied: 'Sichere Antwort kopiert',
    printReport: 'Drucken / PDF-Bericht speichern',
    reportHeading: 'Sicherheitsbewertungsbericht vor Aktion',
    checkedItemLabel: 'Geprüftes Element',
    timestampLabel: 'Datum & Uhrzeit',
    safeReplyTemplate:
      'Hallo, vielen Dank für Ihre Nachricht. Aus Sicherheitsgründen klicke ich nicht auf Links, teile keine Bestätigungscodes und gebe keine Zahlungen direkt aus unerwarteten Nachrichten frei. Ich werde diese Anfrage unabhängig über Ihre offizielle Website oder veröffentlichte Telefonnummer prüfen. Vielen Dank für Ihr Verständnis.',
    qrDecoding: 'QR-Bild wird lokal entschlüsselt…',
    noMatchingHistory: 'Keine gespeicherten Prüfungen entsprechen Ihrer Suche oder dem Filter.',
    resetFilters: 'Filter zurücksetzen',
    confirmClear: 'Löschen bestätigen?',
    clearHistory: 'Verlauf löschen',
  },
  fr: {
    copySafeReply: 'Copier une réponse sûre',
    safeReplyCopied: 'Réponse sûre copiée',
    printReport: 'Imprimer / Enregistrer PDF',
    reportHeading: 'Rapport d’évaluation de sécurité avant action',
    checkedItemLabel: 'Élément vérifié',
    timestampLabel: 'Date et heure',
    safeReplyTemplate:
      'Bonjour, merci pour votre message. Pour des raisons de sécurité, je ne clique pas sur les liens, ne partage pas de codes de vérification et n’approuve aucun paiement directement depuis un message non sollicité. Je vais vérifier cette demande de manière indépendante via votre site officiel ou votre numéro publié. Merci de votre compréhension.',
    qrDecoding: 'Décodage local de l’image QR…',
    noMatchingHistory: 'Aucune vérification enregistrée ne correspond à votre recherche ou filtre.',
    resetFilters: 'Réinitialiser les filtres',
    confirmClear: 'Confirmer ?',
    clearHistory: 'Effacer l’historique',
  },
  es: {
    copySafeReply: 'Copiar respuesta segura',
    safeReplyCopied: 'Respuesta segura copiada',
    printReport: 'Imprimir / Guardar PDF',
    reportHeading: 'Informe de evaluación de seguridad previa',
    checkedItemLabel: 'Elemento comprobado',
    timestampLabel: 'Fecha y hora',
    safeReplyTemplate:
      'Hola, gracias por escribirme. Por motivos de seguridad, no hago clic en enlaces, no comparto códigos de verificación ni apruebo pagos directamente desde mensajes recibidos. Confirmaré esta solicitud de forma independiente a través de su sitio web oficial o teléfono publicado. Gracias por su comprensión.',
    qrDecoding: 'Decodificando imagen QR localmente…',
    noMatchingHistory: 'Ninguna verificación guardada coincide con tu búsqueda o filtro.',
    resetFilters: 'Restablecer filtros',
    confirmClear: '¿Confirmar borrado?',
    clearHistory: 'Borrar historial',
  },
  pt: {
    copySafeReply: 'Copiar resposta segura',
    safeReplyCopied: 'Resposta segura copiada',
    printReport: 'Imprimir / Salvar PDF',
    reportHeading: 'Relatório de avaliação de segurança pré-ação',
    checkedItemLabel: 'Item verificado',
    timestampLabel: 'Data e hora',
    safeReplyTemplate:
      'Olá, obrigado pelo contato. Por motivos de segurança, não clico em links, não compartilho códigos de verificação nem aprovo pagamentos diretamente a partir de mensagens recebidas. Vou confirmar este pedido de forma independente pelo seu site oficial ou telefone publicado. Obrigado pela compreensão.',
    qrDecoding: 'Decodificando imagem QR localmente…',
    noMatchingHistory: 'Nenhuma verificação salva corresponde à busca ou ao filtro.',
    resetFilters: 'Limpar filtros',
    confirmClear: 'Confirmar limpeza?',
    clearHistory: 'Limpar histórico',
  },
  it: {
    copySafeReply: 'Copia risposta sicura',
    safeReplyCopied: 'Risposta sicura copiata',
    printReport: 'Stampa / Salva PDF',
    reportHeading: 'Rapporto di valutazione sicurezza pre-azione',
    checkedItemLabel: 'Elemento controllato',
    timestampLabel: 'Data e ora',
    safeReplyTemplate:
      'Salve, grazie per il messaggio. Per motivi di sicurezza non apro link, non condivido codici di verifica e non autorizzo pagamenti direttamente dai messaggi ricevuti. Verificherò questa richiesta in modo indipendente tramite il sito ufficiale o il numero pubblicato. Grazie per la collaborazione.',
    qrDecoding: 'Decodifica locale dell’immagine QR…',
    noMatchingHistory: 'Nessun controllo salvato corrisponde alla ricerca o al filtro.',
    resetFilters: 'Reimposta filtri',
    confirmClear: 'Confermi?',
    clearHistory: 'Cancella cronologia',
  },
  ru: {
    copySafeReply: 'Копировать безопасный ответ',
    safeReplyCopied: 'Ответ скопирован',
    printReport: 'Печать / Сохранить PDF',
    reportHeading: 'Отчёт о проверке безопасности перед действием',
    checkedItemLabel: 'Проверенный элемент',
    timestampLabel: 'Дата и время',
    safeReplyTemplate:
      'Здравствуйте, спасибо за обращение. В целях безопасности я не перехожу по ссылкам, не сообщаю коды подтверждения и не подтверждаю платежи напрямую из полученных сообщений. Я проверю этот запрос самостоятельно через ваш официальный сайт или опубликованный номер телефона. Благодарю за понимание.',
    qrDecoding: 'Локальное распознавание QR-изображения…',
    noMatchingHistory: 'Нет сохранённых проверок, подходящих под поиск или фильтр.',
    resetFilters: 'Сбросить фильтры',
    confirmClear: 'Подтвердить очистку?',
    clearHistory: 'Очистить историю',
  },
  zh: {
    copySafeReply: '复制安全回复',
    safeReplyCopied: '已复制安全回复',
    printReport: '打印 / 保存 PDF 报告',
    reportHeading: '行动前安全评估报告',
    checkedItemLabel: '已检查内容',
    timestampLabel: '日期与时间',
    safeReplyTemplate:
      '您好，感谢联系。出于安全考虑，我不会直接点击来历不明消息中的链接、不会分享验证码，也不会直接批准付款。我将通过贵方官方网站或公开电话号码独立核实此请求。感谢您的理解与配合。',
    qrDecoding: '正在本地解析二维码图片…',
    noMatchingHistory: '没有与搜索或所选结论筛选条件匹配的记录。',
    resetFilters: '重置筛选',
    confirmClear: '确认清空？',
    clearHistory: '清空历史记录',
  },
  ja: {
    copySafeReply: '安全な返信をコピー',
    safeReplyCopied: '返信をコピーしました',
    printReport: '印刷 / PDFレポート保存',
    reportHeading: '行動前 安全評価レポート',
    checkedItemLabel: '検査対象',
    timestampLabel: '日時',
    safeReplyTemplate:
      'ご連絡ありがとうございます。安全上の理由から、受信したメッセージ内のリンクのクリック、認証コードの共有、支払いの承認は直接行いません。公式サイトまたは公開されている公式電話番号を通じて別途確認いたします。ご理解のほどよろしくお願いいたします。',
    qrDecoding: 'QR画像をローカルで解析中…',
    noMatchingHistory: '検索条件または選択した判定に一致する履歴はありません。',
    resetFilters: 'フィルターを解除',
    confirmClear: '削除しますか？',
    clearHistory: '履歴をクリア',
  },
  ko: {
    copySafeReply: '안전한 답장 복사',
    safeReplyCopied: '답장이 복사되었습니다',
    printReport: '인쇄 / PDF 보고서 저장',
    reportHeading: '행동 전 안전 평가 보고서',
    checkedItemLabel: '검사 항목',
    timestampLabel: '날짜 및 시간',
    safeReplyTemplate:
      '안녕하세요, 연락 주셔서 감사합니다. 보안상의 이유로 수신된 메시지의 링크를 클릭하거나 인증번호를 공유하거나 결제를 직접 승인하지 않습니다. 공식 웹사이트나 공개된 대표 번호를 통해 독립적으로 확인하겠습니다. 양해해 주셔서 감사합니다.',
    qrDecoding: 'QR 이미지를 로컬에서 해독하는 중…',
    noMatchingHistory: '검색어 또는 선택한 판정 필터와 일치하는 기록이 없습니다.',
    resetFilters: '필터 초기화',
    confirmClear: '정말 삭제할까요?',
    clearHistory: '기록 지우기',
  },
  hi: {
    copySafeReply: 'सुरक्षित उत्तर कॉपी करें',
    safeReplyCopied: 'सुरक्षित उत्तर कॉपी हो गया',
    printReport: 'प्रिंट / PDF रिपोर्ट सहेजें',
    reportHeading: 'कार्रवाई से पहले सुरक्षा मूल्यांकन रिपोर्ट',
    checkedItemLabel: 'जाँचा गया आइटम',
    timestampLabel: 'दिनांक और समय',
    safeReplyTemplate:
      'नमस्ते, संपर्क करने के लिए धन्यवाद। सुरक्षा कारणों से मैं प्राप्त संदेशों से सीधे लिंक पर क्लिक नहीं करता, सत्यापन कोड साझा नहीं करता और भुगतान स्वीकृत नहीं करता। मैं इस अनुरोध की आपकी आधिकारिक वेबसाइट या प्रकाशित फ़ोन नंबर के माध्यम से स्वतंत्र रूप से पुष्टि करूँगा। आपके सहयोग के लिए धन्यवाद।',
    qrDecoding: 'QR छवि को स्थानीय रूप से डिकोड किया जा रहा है…',
    noMatchingHistory: 'आपकी खोज या चयनित निर्णय फ़िल्टर से मेल खाने वाला कोई रिकॉर्ड नहीं मिला।',
    resetFilters: 'फ़िल्टर रीसेट करें',
    confirmClear: 'हटाने की पुष्टि करें?',
    clearHistory: 'इतिहास साफ़ करें',
  },
};
