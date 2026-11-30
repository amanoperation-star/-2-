import React, { useState } from 'react';
import { Sparkles, Send, Bot, User, Loader2 } from 'lucide-react';

import { isNativeCapacitorApp } from '../utils/nativeAndroidBridge';

interface Message {
  role: 'user' | 'assistant';
  content: string;
}

export const AiAssistant: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'assistant',
      content:
        'أهلاً بك! أنا مساعدك الشرعي الذكي. يمكنك سؤالي عن أحكام الصلاة، الطهارة، الأذكار، الأدعية، أو أي استفسار ديني وسأجيبك بإذن الله.',
    },
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;

    const userMessage = input.trim();
    setInput('');
    setMessages((prev) => [...prev, { role: 'user', content: userMessage }]);
    setIsLoading(true);

    try {
      const savedBaseUrl =
        (typeof window !== 'undefined' ? localStorage.getItem('remote_api_base_url') : null) ||
        import.meta.env.VITE_API_BASE_URL ||
        '';
      const cleanBase = savedBaseUrl.trim().replace(/\/+$/, '');
      if (isNativeCapacitorApp() && !cleanBase) {
        setMessages((prev) => [
          ...prev,
          {
            role: 'assistant',
            content:
              'تعمل نسخة الأندرويد (APK) محلياً بدون خادم. لتفعيل المساعد الذكي داخل التطبيق، أضف رابط الخادم السحابي في الإعدادات ← الأندرويد والشاشات (APK)، بينما تعمل المواقيت والأذان والقرآن والأذكار محلياً دون اتصال.',
          },
        ]);
        setIsLoading(false);
        return;
      }
      const chatUrl = cleanBase ? `${cleanBase}/api/chat` : '/api/chat';
      const res = await fetch(chatUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: userMessage }),
      });
      const data = await res.json();
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: data.reply || data.error || 'عذراً، حدث خطأ ما.' },
      ]);
    } catch (err) {
      console.error(err);
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content:
            'عذراً، تعذر الاتصال بالمساعد الذكي. يرجى المحاولة مرة أخرى أو التحقق من رابط الخادم في الإعدادات.',
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const sampleQuestions = [
    'ما هي أحكام صلاة المسافر وقصر الصلاة؟',
    'كيف أصلي صلاة الفجر بخشوع وطمأنينة؟',
    'ما هي أفضل الأدعية المستجابة في الثلث الأخير من الليل؟',
    'ما هي فضائل سورة الكهف يوم الجمعة؟',
  ];

  return (
    <div dir="rtl" className="max-w-3xl mx-auto space-y-6 animate-fade-in">
      <div
        style={{
          background: 'linear-gradient(155deg, #071E17 0%, #04120D 100%)',
          border: '1px solid rgba(207, 166, 50, 0.42)',
        }}
        className="theme-keep-light rounded-[26px] p-4 sm:p-6 md:p-8 shadow-[0_18px_46px_rgba(0,0,0,0.5)] flex flex-col h-[620px] sm:h-[650px]"
      >
        {/* Header */}
        <div className="flex items-center gap-3 pb-4 border-b border-[#CFA632]/25">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#F6D884] to-[#CFA632] flex items-center justify-center text-[#04120D] shadow-md shrink-0">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-xl font-bold text-[#F6D884] font-amiri">المساعد الشرعي الذكي</h3>
            <p className="text-xs text-slate-300">إجابات شرعية موثوقة مستندة للقرآن والسنة</p>
          </div>
        </div>

        {/* Messages Container */}
        <div className="flex-1 overflow-y-auto py-4 space-y-4 pl-1">
          {messages.map((msg, idx) => (
            <div
              key={idx}
              className={`flex items-start gap-3 ${
                msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'
              }`}
            >
              <div
                className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border ${
                  msg.role === 'user'
                    ? 'bg-[#CFA632] border-[#F6D884] text-[#04120D]'
                    : 'bg-[#0A241C] border-[#34D399]/40 text-[#34D399]'
                }`}
              >
                {msg.role === 'user' ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
              </div>

              <div
                className={`max-w-[82%] rounded-2xl p-4 text-sm leading-relaxed ${
                  msg.role === 'user'
                    ? 'bg-[#0A241C] border border-[#CFA632]/45 text-white rounded-tl-none'
                    : 'bg-[#04120D]/90 border border-[#CFA632]/25 text-slate-100 rounded-tr-none'
                }`}
              >
                {msg.content}
              </div>
            </div>
          ))}

          {isLoading && (
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-[#0A241C] border border-[#34D399]/40 text-[#34D399] flex items-center justify-center">
                <Bot className="w-4 h-4" />
              </div>
              <div className="bg-[#04120D]/90 border border-[#CFA632]/25 rounded-2xl p-4 text-slate-300 flex items-center gap-2 text-sm">
                <Loader2 className="w-4 h-4 animate-spin text-[#34D399]" />
                <span>جاري صياغة الإجابة الشرعية...</span>
              </div>
            </div>
          )}
        </div>

        {/* Suggested Questions */}
        {messages.length <= 1 && (
          <div className="py-2 flex flex-wrap gap-2">
            {sampleQuestions.map((q, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setInput(q)}
                className="min-h-[40px] text-xs bg-[#04120D] text-[#F6D884] border border-[#CFA632]/30 px-3 py-1.5 rounded-xl hover:border-[#F6D884] hover:bg-[#0A241C] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F6D884]"
              >
                {q}
              </button>
            ))}
          </div>
        )}

        {/* Input Form */}
        <form onSubmit={handleSend} className="pt-4 border-t border-[#CFA632]/25 flex items-center gap-2">
          <input
            type="text"
            placeholder="اكتب سؤالك الديني هنا..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            className="flex-1 min-h-[44px] bg-[#04120D] border border-[#CFA632]/35 rounded-2xl px-4 py-3 text-sm text-slate-100 placeholder-slate-400 focus:outline-none focus:border-[#F6D884]"
          />
          <button
            type="submit"
            disabled={isLoading || !input.trim()}
            aria-label="إرسال السؤال"
            className="min-w-[44px] min-h-[44px] p-3 rounded-2xl bg-gradient-to-r from-[#F6D884] to-[#CFA632] text-[#04120D] hover:brightness-105 transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-md cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F6D884]"
          >
            <Send className="w-5 h-5" />
          </button>
        </form>
      </div>
    </div>
  );
};
