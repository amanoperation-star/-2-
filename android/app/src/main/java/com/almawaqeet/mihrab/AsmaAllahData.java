package com.almawaqeet.mihrab;

public final class AsmaAllahData {
    private AsmaAllahData() {}

    public static final class VoiceProfile {
        public final String id;
        public final String nameAr;
        public final String shortNameAr;
        public final String styleAr;
        public final String assetPath;
        public final String[] remoteUrls;
        public final double introOffsetSec;
        public final double outroOffsetSec;
        public final double expectedDurationSec;

        public VoiceProfile(
            String id,
            String nameAr,
            String shortNameAr,
            String styleAr,
            String assetPath,
            String[] remoteUrls,
            double introOffsetSec,
            double outroOffsetSec,
            double expectedDurationSec
        ) {
            this.id = id;
            this.nameAr = nameAr;
            this.shortNameAr = shortNameAr;
            this.styleAr = styleAr;
            this.assetPath = assetPath;
            this.remoteUrls = remoteUrls != null ? remoteUrls : new String[0];
            this.introOffsetSec = introOffsetSec;
            this.outroOffsetSec = outroOffsetSec;
            this.expectedDurationSec = expectedDurationSec;
        }
    }

    public static final class NameEntry {
        public final int number;
        public final String name;
        public final String meaning;
        public final String dua;

        public NameEntry(int number, String name, String meaning) {
            this.number = number;
            this.name = name;
            this.meaning = meaning;
            this.dua = "اللَّهُمَّ إِنِّي أَسْأَلُكَ بِاسْمِكَ «"
                + name
                + "» أَنْ تَمْلَأَ قَلْبِي طُمَأْنِينَةً وَتُيَسِّرَ لِي أَمْرِي كُلَّهُ.";
        }
    }

    public static final VoiceProfile VOICE_RADIO_TV = new VoiceProfile(
        "radio_tv",
        "الإذاعة والتلفزيون المصري (الشيوخ الأربعة)",
        "الإذاعة والتلفزيون",
        "التسجيل الإذاعي والتلفزيوني الكلاسيكي الخالد",
        "/audio/asma-radio-tv.mp3",
        new String[] {
            "https://archive.org/download/Ebtehalat_Ramadan/%D8%A3%D8%B3%D9%85%D8%A7%D8%A1%20%D8%A7%D9%84%D9%84%D9%87%20%D8%A7%D9%84%D8%AD%D8%B3%D9%86%D9%89%20-%20%20%D8%A7%D9%84%D8%B4%D9%8A%D9%88%D8%AE%20%D8%A7%D9%84%D8%A3%D8%B1%D8%A8%D8%B9%D8%A9.mp3"
        },
        11.0,
        5.0,
        202.2
    );

    public static final VoiceProfile VOICE_CALM_SHEIKH = new VoiceProfile(
        "calm_sheikh",
        "الشيخ مشاري راشد العفاسي (صوت هادئ ومريح)",
        "الشيخ مشاري العفاسي",
        "أداء روحي هادئ ومريح للقلب",
        "/audio/asma-calm-sheikh.mp3",
        new String[] {
            "https://archive.org/download/way2sona_20160320_1800/32-Asmaallahalhosna.mp3"
        },
        12.0,
        6.0,
        286.6
    );

    public static final VoiceProfile[] VOICES = new VoiceProfile[] {
        VOICE_RADIO_TV,
        VOICE_CALM_SHEIKH
    };

    public static VoiceProfile getVoiceProfile(String id) {
        if ("calm_sheikh".equals(id)) {
            return VOICE_CALM_SHEIKH;
        }
        return VOICE_RADIO_TV;
    }

    public static int computeActiveNameNumber(int currentMs, int durationMs, VoiceProfile profile) {
        VoiceProfile p = profile != null ? profile : VOICE_RADIO_TV;
        double durSec = durationMs > 20_000 ? durationMs / 1000.0 : p.expectedDurationSec;
        double curSec = Math.max(0.0, currentMs / 1000.0);
        double safeIntro = Math.max(0.0, Math.min(durSec * 0.2, p.introOffsetSec));
        double safeOutro = Math.max(0.0, Math.min(durSec * 0.15, p.outroOffsetSec));
        double effectiveSpan = Math.max(10.0, durSec - safeIntro - safeOutro);
        double elapsedInNames = Math.max(0.0, curSec - safeIntro);
        if (elapsedInNames <= 0.0) {
            return 1;
        }
        double progress = Math.min(0.9999, elapsedInNames / effectiveSpan);
        int num = (int) Math.floor(progress * 99.0) + 1;
        return Math.max(1, Math.min(99, num));
    }

    public static int computeSeekPositionMs(int nameNumber, int durationMs, VoiceProfile profile) {
        VoiceProfile p = profile != null ? profile : VOICE_RADIO_TV;
        double durSec = durationMs > 20_000 ? durationMs / 1000.0 : p.expectedDurationSec;
        double safeIntro = Math.max(0.0, Math.min(durSec * 0.2, p.introOffsetSec));
        double safeOutro = Math.max(0.0, Math.min(durSec * 0.15, p.outroOffsetSec));
        double effectiveSpan = Math.max(10.0, durSec - safeIntro - safeOutro);
        int clampedName = Math.max(1, Math.min(99, nameNumber));
        double targetSec = safeIntro + ((clampedName - 1) / 99.0) * effectiveSpan;
        double maxTarget = Math.max(0.0, durSec - 0.5);
        return (int) Math.round(Math.max(0.0, Math.min(maxTarget, targetSec)) * 1000.0);
    }

    public static NameEntry getNameEntry(int number) {
        int idx = Math.max(0, Math.min(NAMES.length - 1, number - 1));
        return NAMES[idx];
    }

    public static String toArabicDigits(int value) {
        String raw = String.valueOf(value);
        StringBuilder sb = new StringBuilder(raw.length());
        for (int i = 0; i < raw.length(); i++) {
            char ch = raw.charAt(i);
            if (ch >= '0' && ch <= '9') {
                sb.append((char) ('\u0660' + (ch - '0')));
            } else {
                sb.append(ch);
            }
        }
        return sb.toString();
    }

    public static String formatTimeMmSs(int ms) {
        int totalSec = Math.max(0, ms / 1000);
        int m = totalSec / 60;
        int s = totalSec % 60;
        String minStr = (m < 10 ? "0" : "") + m;
        String secStr = (s < 10 ? "0" : "") + s;
        return minStr + ":" + secStr;
    }

    public static final NameEntry[] NAMES = new NameEntry[] {
        new NameEntry(1, "اللَّهُ", "الجامع لمعاني الألوهية والكمال، المستحق للعبادة وحده"),
        new NameEntry(2, "الرَّحْمَٰنُ", "ذو الرحمة الواسعة الشاملة لجميع الخلق في الدنيا"),
        new NameEntry(3, "الرَّحِيمُ", "المتفضل بالرحمة الخاصة بعباده المؤمنين في الدنيا والآخرة"),
        new NameEntry(4, "الْمَلِكُ", "المالك لكل شيء، المتصرف في الكون كيف يشاء بلا معقب"),
        new NameEntry(5, "الْقُدُّوسُ", "المنزَّه عن كل نقص وعيب، المعظَّم بالكمال المطلق"),
        new NameEntry(6, "السَّلَامُ", "السالم من كل عيب ونقص، ومانح الأمان والسلام لعباده"),
        new NameEntry(7, "الْمُؤْمِنُ", "المصدّق لوعده ورسله، ومانح الأمن والطمأنينة لخلقه"),
        new NameEntry(8, "الْمُهَيْمِنُ", "الرقيب الحافظ الشاهد على كل قول وعمل ونية"),
        new NameEntry(9, "الْعَزِيزُ", "الغالب الذي لا يُقهر، القوي المنيع الذي يعتز به أولياؤه"),
        new NameEntry(10, "الْجَبَّارُ", "جابر القلوب المنكسرة، والقاهر فوق كل شيء بحكمته"),
        new NameEntry(11, "الْمُتَكَبِّرُ", "المتعالي عن صفات النقص والظلم، المستحق للعظمة وحده"),
        new NameEntry(12, "الْخَالِقُ", "المُبدع للكون من العدم على غير مثال سابق"),
        new NameEntry(13, "الْبَارِئُ", "المنفّذ لخلقه المبرّئ له من التفاوت والخلل"),
        new NameEntry(14, "الْمُصَوِّرُ", "المُبدع لصور المخلوقات وهيئاتها بدقة وحكمة"),
        new NameEntry(15, "الْغَفَّارُ", "كثير المغفرة والستر لذنوب عباده مهما عظمت إذا تابوا"),
        new NameEntry(16, "الْقَهَّارُ", "الذي خضعت له الرقاب وذلّت له الجبابرة بسلطانه"),
        new NameEntry(17, "الْوَهَّابُ", "كثير العطايا والهبات بلا مقابل وبلا حدود"),
        new NameEntry(18, "الرَّزَّاقُ", "المتكفل بأرزاق جميع المخلوقات المادية والقلبية"),
        new NameEntry(19, "الْفَتَّاحُ", "الفاتح لأبواب الرحمة والرزق والتيسير والمغاليق كلها"),
        new NameEntry(20, "الْعَلِيمُ", "المحيط علمه بالظواهر والبواطن والماضي والمستقبل"),
        new NameEntry(21, "الْقَابِضُ", "المُمسك للرزق أو الأرواح بحكمته وعدله اختباراً وتأديباً"),
        new NameEntry(22, "الْبَاسِطُ", "الموسّع للرزق والرحمة والانشراح في القلوب"),
        new NameEntry(23, "الْخَافِضُ", "الذي يخفض من استحق الخفض من المتكبرين والظالمين"),
        new NameEntry(24, "الرَّافِعُ", "الذي يرفع قدر أوليائه وأهل الإيمان والعلم"),
        new NameEntry(25, "الْمُعِزُّ", "مانح العزة والكرامة والرفعة لمن أطاعه وتوكل عليه"),
        new NameEntry(26, "الْمُذِلُّ", "الذي يُذلّ من عاند حقه واستكبر في الأرض"),
        new NameEntry(27, "السَّمِيعُ", "الذي يسمع كل صوت ونجوى ودعاء دون أن يشغله سمع عن سمع"),
        new NameEntry(28, "الْبَصِيرُ", "المُبصر لكل شيء ظاهره وخفيه في ظلمات البر والبحر"),
        new NameEntry(29, "الْحَكَمُ", "الحاكم العدل الذي لا يظلم مثقال ذرة وإليه المرجع"),
        new NameEntry(30, "الْعَدْلُ", "الكامل في عدله وحكمه وتقديره لجميع شؤون عباده"),
        new NameEntry(31, "اللَّطِيفُ", "المُحسن لعباده برفق وخفاء، العالم بدقائق الأمور واحتياجاتهم"),
        new NameEntry(32, "الْخَبِيرُ", "العالم ببواطن الأمور وخفايا النفوس وما لا يُرى"),
        new NameEntry(33, "الْحَلِيمُ", "الذي لا يعاجل بالعقوبة بل يمهل عباده ليتوبوا ويصلحوا"),
        new NameEntry(34, "الْعَظِيمُ", "ذو العظمة والجلال الذي لا يحيط بعظمته عقل بشر"),
        new NameEntry(35, "الْغَفُورُ", "الساتر للذنوب المتجاوز عنها برحمته ومغفرته"),
        new NameEntry(36, "الشَّكُورُ", "الذي يجازي على العمل القليل بالثواب الجزيل الكثير"),
        new NameEntry(37, "الْعَلِيُّ", "المتعالي بذاته وقدره وقهره فوق جميع مخلوقاته"),
        new NameEntry(38, "الْكَبِيرُ", "الأكبر من كل شيء ذاتاً وقدراً وعظمة وجلالاً"),
        new NameEntry(39, "الْحَفِيظُ", "الحافظ لعباده وأعمالهم والكون كله من الزوال والضياع"),
        new NameEntry(40, "الْمُقِيتُ", "الموصل لكل مخلوق قوته وما يقوم به بدنه وروحه"),
        new NameEntry(41, "الْحَسِيبُ", "الكافي لعباده والمحاسب لهم على أعمالهم بالعدل والفضل"),
        new NameEntry(42, "الْجَلِيلُ", "الموصوف بصفات الجلال والكمال والعظمة التامة"),
        new NameEntry(43, "الْكَرِيمُ", "كثير الخير والعطاء الذي يُعطي قبل السؤال وفوق الرجاء"),
        new NameEntry(44, "الرَّقِيبُ", "المطلع الدائم على أحوال عباده وحركات قلوبهم"),
        new NameEntry(45, "الْمُجِيبُ", "القريب الذي يستجيب دعاء المضطرين ويغيث الملهوفين"),
        new NameEntry(46, "الْوَاسِعُ", "واسع الرحمة والمغفرة والرزق والعلم والفضل"),
        new NameEntry(47, "الْحَكِيمُ", "الواضع لكل شيء في موضعه الصحيح بأبلغ حكمة"),
        new NameEntry(48, "الْوَدُودُ", "المُحب لأوليائه، المحبوب في قلوب عباده الصالحين"),
        new NameEntry(49, "الْمَجِيدُ", "واسع المجد والكرم والشرف في ذاته وأفعاله"),
        new NameEntry(50, "الْبَاعِثُ", "باعث الموتى يوم القيامة وباعث الرسل والهمم للخير"),
        new NameEntry(51, "الشَّهِيدُ", "الحاضر المطلع على كل شيء، الشاهد بالحق والعدل"),
        new NameEntry(52, "الْحَقُّ", "الثابت وجوده وكماله، وقوله ووعده وشرعه هو الحق"),
        new NameEntry(53, "الْوَكِيلُ", "الموكول إليه تدبير الأمور والكافي لمن توكل عليه"),
        new NameEntry(54, "الْقَوِيُّ", "ذو القوة التامة المطلقة الذي لا يعجزه شيء"),
        new NameEntry(55, "الْمَتِينُ", "شديد القوة والثبات الذي لا يلحقه ضعف ولا تعب"),
        new NameEntry(56, "الْوَلِيُّ", "الناصر والمُحب والمتولي شؤون عباده المؤمنين"),
        new NameEntry(57, "الْحَمِيدُ", "المستحق للحمد والثناء في كل حال وعلى كل نعمة"),
        new NameEntry(58, "الْمُحْصِي", "المحيط بعدد كل شيء ومقداره بدقة لا يفوتها شيء"),
        new NameEntry(59, "الْمُبْدِئُ", "الذي بدأ خلق الكائنات أول مرة من غير مثال سابق"),
        new NameEntry(60, "الْمُعِيدُ", "الذي يُعيد الخلق بعد فنائهم للبعث والحساب"),
        new NameEntry(61, "الْمُحْيِي", "واهب الحياة للأبدان والقلوب والأرض بعد موتها"),
        new NameEntry(62, "الْمُمِيتُ", "مقدّر الموت على كل حي بحكمته وآجاله"),
        new NameEntry(63, "الْحَيُّ", "ذو الحياة الأزلية الأبدية الكاملة التي لا يعتريها زوال"),
        new NameEntry(64, "الْقَيُّومُ", "القائم بنفسه المقيم لكل ما في الكون بتدبيره وحفظه"),
        new NameEntry(65, "الْوَاجِدُ", "الغني الذي يجد كل ما أراد ولا يفتقر إلى شيء"),
        new NameEntry(66, "الْمَاجِدُ", "عظيم الشرف والمجد والكرم المتعالي في صفاته"),
        new NameEntry(67, "الْوَاحِدُ", "المنفرد بالكمال والألوهية والربوبية لا شريك له"),
        new NameEntry(68, "الصَّمَدُ", "المقصود في الحوائج كلها، الكامل الذي يُستعان به وحده"),
        new NameEntry(69, "الْقَادِرُ", "القادر على كل شيء لا يردّ مشيئته مانع"),
        new NameEntry(70, "الْمُقْتَدِرُ", "تام القدرة والمبالغ في إظهار آثار قدرته وإبداعه"),
        new NameEntry(71, "الْمُقَدِّمُ", "الذي يقدّم ما يشاء من عباده وأقداره بحكمته"),
        new NameEntry(72, "الْمُؤَخِّرُ", "الذي يؤخّر ما يشاء لحكمة بالغة يعلمها"),
        new NameEntry(73, "الْأَوَّلُ", "الذي ليس قبله شيء، السابق لكل وجود"),
        new NameEntry(74, "الْآخِرُ", "الذي ليس بعده شيء، الباقي بعد فناء كل مخلوق"),
        new NameEntry(75, "الظَّاهِرُ", "العالي فوق كل شيء الظاهر بآياته وبراهينه"),
        new NameEntry(76, "الْبَاطِنُ", "المحتجب عن الأبصار في الدنيا والعالم بالخفايا والأسرار"),
        new NameEntry(77, "الْوَالِي", "المالك المتصرف في الكون كله والمُدبر لأموره"),
        new NameEntry(78, "الْمُتَعَالِي", "المرتفع في جلاله وعظمته فوق كل تصور"),
        new NameEntry(79, "الْبَرُّ", "واسع الإحسان والعطف واللطف بعباده الصادقين"),
        new NameEntry(80, "التَّوَّابُ", "الذي يوفق عباده للتوبة ثم يقبلها ويمحو أثرها"),
        new NameEntry(81, "الْمُنْتَقِمُ", "الذي يأخذ الظالمين والمصرّين على الباطل بعد الإعذار"),
        new NameEntry(82, "الْعَفُوُّ", "الماحي للذنوب والصفوح عنها كأن لم تكن برحمته"),
        new NameEntry(83, "الرَّءُوفُ", "شديد الرحمة والشفقة والرفق بعباده"),
        new NameEntry(84, "مَالِكُ الْمُلْكِ", "صاحب الملك التام يعطي الملك لمن يشاء وينزعه ممن يشاء"),
        new NameEntry(85, "ذُو الْجَلَالِ وَالْإِكْرَامِ", "صاحب العظمة المستحق للهيبة والمانح للكرم والإحسان"),
        new NameEntry(86, "الْمُقْسِطُ", "العادل في حكمه والمنصف للمظلوم من الظالم"),
        new NameEntry(87, "الْجَامِعُ", "الجامع للخلق يوم القيامة، والجامع للقلوب والكمالات"),
        new NameEntry(88, "الْغَنِيُّ", "المستغني بذاته عن كل خلقه، وكل الخلق فقراء إليه"),
        new NameEntry(89, "الْمُغْنِي", "الذي يغني عباده بفضله ويرزقهم القناعة والرضا"),
        new NameEntry(90, "الْمَانِعُ", "المانع لأوليائه من السوء والمُمسك لما يشاء بحكمته"),
        new NameEntry(91, "الضَّارُّ", "المقدّر للابتلاء والشدة بحكمته ليمتحن ويرفع الدرجات"),
        new NameEntry(92, "النَّافِعُ", "الموصل للنفع والخير والبركة لمن يشاء من خلقه"),
        new NameEntry(93, "النُّورُ", "منوّر السماوات والأرض وهادي القلوب بنور الإيمان"),
        new NameEntry(94, "الْهَادِي", "المُرشد لعباده إلى طريق الحق والخير والفلاح"),
        new NameEntry(95, "الْبَدِيعُ", "المُبدع للخلق على غير مثال سابق في غاية الجمال"),
        new NameEntry(96, "الْبَاقِي", "الدائم الوجود الذي لا يزول ولا يفنى أبداً"),
        new NameEntry(97, "الْوَارِثُ", "الباقي بعد فناء الخلق وإليه ترجع الأملاك كلها"),
        new NameEntry(98, "الرَّشِيدُ", "المُسدّد لأفعال عباده إلى الصواب والرشد والحكمة"),
        new NameEntry(99, "الصَّبُورُ", "الذي يمهل العصاة ولا يعاجلهم بالعقوبة لحكمته"),
    };
}
