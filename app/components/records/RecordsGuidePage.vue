<script setup lang="ts">
import type { JudCategory, RecordsDates } from '~/types/records'

const props = defineProps<{
  dates: RecordsDates
}>()

interface TocItem {
  id: string
  label: string
}

interface FetchDateRow {
  category: string
  source: string
  cadence: string
  dateText: string
}

interface LawEntry {
  name: string
  description: string
}

interface LabArticleEntry {
  article: string
  description: string
  url: string | null
  renamedNote?: string
}

interface LabArticleGroup {
  law: string
  renamedNote?: string
  items: LabArticleEntry[]
}

interface JudLawGroup {
  category: JudCategory
  color: string
  summary: string
  scopeLabel: string
  statutes: string[]
  note?: string
}

const TOC_ITEMS: TocItem[] = [
  { id: 'matching', label: '一、資料串接與收錄原則' },
  { id: 'definitions', label: '二、關鍵名詞與欄位定義' },
  { id: 'law-selection', label: '三、法令選取與排除原因' },
  { id: 'law-list', label: '四、完整篩選法條清單' },
]

const LAB_LAW_ORDER = ['勞動基準法', '性別平等工作法', '勞工職業災害保險及保護法'] as const

const JUD_STATUTE_DETAILS: Record<JudCategory, { scopeLabel: string, statutes: string[], note?: string }> = {
  環境刑事: {
    scopeLabel: '8 部法規',
    statutes: [
      '空氣污染防制法',
      '水污染防治法',
      '飲用水管理條例',
      '廢棄物清理法',
      '毒性及關注化學物質管理法（2019 年以前稱《毒性化學物質管理法》）',
      '土壤及地下水污染整治法',
      '噪音管制法',
      '環境影響評估法',
    ],
  },
  勞動刑事: {
    scopeLabel: '4 部法規及職災過失致死傷',
    statutes: [
      '勞動基準法',
      '性別平等工作法（2023 年以前稱《性別工作平等法》）',
      '職業安全衛生法（含舊稱《勞工安全衛生法》）',
      '勞工職業災害保險及保護法（含舊稱《職業災害勞工保護法》）',
      '《刑法》過失致死、過失傷害（限經裁判書全文判讀屬職業災害者）',
    ],
    note: '過失致死與過失傷害案件依《職業安全衛生法》第 2 條第 5 款職業災害定義判讀全文，工作者於勞動場所因設施、車輛或作業活動致死傷始計入，通勤交通事故不納入。',
  },
  誠信法遵刑事: {
    scopeLabel: '10 部法規',
    statutes: [
      '貪污治罪條例',
      '證券交易法',
      '商業會計法',
      '公平交易法',
      '政府採購法',
      '銀行法',
      '稅捐稽徵法（僅納刑事逃漏稅，不含稅務行政爭訟）',
      '營業秘密法',
      '洗錢防制法',
      '公司法',
    ],
    note: '不納入單純《刑法》背信、侵占、詐欺、偽造文書案件，主因此類案件多屬員工掏空公司或外人偽造文件，企業為被害方。另國營事業員工因具公務員身分而適用《貪污治罪條例》，民營企業同類行為多歸入背信罪，比較案件數時宜留意法規適用差異。',
  },
}

const formatDateValue = (value: string | undefined): string => value || '尚未載入'

const fetchDates = computed<FetchDateRow[]>(() => {
  const d = props.dates
  const envDate = d['環境裁處']['擷取日期']
    ? `${d['環境裁處']['擷取日期']}${d['環境裁處']['最新裁處日期'] ? `（裁處時間至 ${d['環境裁處']['最新裁處日期']}）` : ''}`
    : '尚未載入'
  return [
    { category: '環境裁罰', source: '環境部：列管事業污染源裁處資料', cadence: '每日更新', dateText: envDate },
    { category: '勞動裁罰', source: '勞動部：違反勞動基準法裁處資料', cadence: '每日更新', dateText: formatDateValue(d['勞基法裁處']['擷取日期']) },
    { category: '勞動裁罰', source: '勞動部：違反性別平等工作法裁處資料', cadence: '每日更新', dateText: formatDateValue(d['性工法裁處']['擷取日期']) },
    { category: '勞動裁罰', source: '勞動部：違反勞工職業災害保險及保護法裁處資料', cadence: '每日更新', dateText: formatDateValue(d['職災保險法裁處']['擷取日期']) },
    { category: '工安與職災', source: '勞動部：違反職業安全衛生法裁處資料', cadence: '每日更新', dateText: formatDateValue(d['職安法裁處']['擷取日期']) },
    { category: '工安與職災', source: '職安署：重大職業災害公開網（開放資料 API）', cadence: '每週更新', dateText: formatDateValue(d['重大職災']['擷取日期']) },
    { category: '工安與職災', source: '職安署：重大職業災害公開網（網頁明細與檢查報告）', cadence: '每週更新', dateText: formatDateValue(d['重大職災網頁']['擷取日期']) },
    { category: '工安與職災', source: '職安署：職場重大災害檢查訊息', cadence: '每週更新', dateText: formatDateValue(d['職場重大災害檢查']['擷取日期']) },
    { category: '司法案件', source: '司法院：裁判書系統（刑事裁判）', cadence: '每週檢索', dateText: d['司法案件']['檢索至'] ? `檢索至 ${d['司法案件']['檢索至']}` : '尚未載入' },
  ]
})

const envLaws = computed<LawEntry[]>(() =>
  Object.entries(ENV_LAW_DESCRIPTIONS)
    .filter((entry): entry is [string, string] => Boolean(entry[1]))
    .map(([name, description]) => ({ name, description })),
)

const labActs = computed<LawEntry[]>(() =>
  LABOUR_ACTS.map(act => ({
    name: act,
    description: LAB_ACT_DESCRIPTIONS[act] ?? '',
  })),
)

const labArticleGroups = computed<LabArticleGroup[]>(() => {
  const grouped = new Map<string, LabArticleEntry[]>(LAB_LAW_ORDER.map(law => [law, []]))
  for (const [article, description] of Object.entries(LAB_ARTICLE_DESCRIPTIONS)) {
    if (!description || article.startsWith('性別工作平等法')) continue
    const law = LAB_LAW_ORDER.find(name => article.startsWith(name))
    if (!law) continue
    grouped.get(law)!.push({
      article,
      description,
      url: labArticleUrl(article),
      ...(law === '性別平等工作法' ? { renamedNote: '2023 年以前稱《性別工作平等法》' } : {}),
    })
  }
  return LAB_LAW_ORDER.map(law => ({
    law,
    ...(law === '性別平等工作法' ? { renamedNote: '2023 年以前稱《性別工作平等法》' } : {}),
    items: grouped.get(law) ?? [],
  }))
})

const totalLabArticles = computed(() =>
  labArticleGroups.value.reduce((sum, group) => sum + group.items.length, 0),
)

const oshLaws = computed<LawEntry[]>(() =>
  Object.entries(OSH_LAW_DESCRIPTIONS)
    .filter((entry): entry is [string, string] => Boolean(entry[1]))
    .map(([name, description]) => ({ name, description })),
)

const oshSubRules = computed<LawEntry[]>(() =>
  OSH_LAW_PREFIXES
    .filter(([prefix]) => prefix !== '職業安全衛生法')
    .map(([name, description]) => ({ name, description })),
)

const oshFallbackNote = computed(() =>
  OSH_LAW_PREFIXES.find(([prefix]) => prefix === '職業安全衛生法')?.[1] ?? '',
)

const judLawGroups = computed<JudLawGroup[]>(() =>
  JUD_CATEGORIES.map(category => ({
    category,
    color: JUD_CATEGORY_COLORS[category],
    summary: JUD_CATEGORY_DESCRIPTIONS[category],
    ...JUD_STATUTE_DETAILS[category],
  })),
)

const lawSubNav = computed<TocItem[]>(() => [
  { id: 'laws-env', label: `環境裁罰法規（${envLaws.value.length} 部）` },
  { id: 'laws-lab', label: `勞動裁罰法規與條文（${labActs.value.length} 部、${totalLabArticles.value} 條）` },
  { id: 'laws-osh', label: `工安與職安法重點條文（${oshLaws.value.length} 條）` },
  { id: 'laws-jud', label: `司法刑事涵蓋法規（${judLawGroups.value.length} 類）` },
])

const scrollToSection = (id: string) => {
  const target = document.getElementById(id)
  if (!target) return
  const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'
  target.scrollIntoView({ behavior, block: 'start' })
}
</script>

<template>
  <article class="guide">
    <NuxtLink to="/records/" class="back-link">
      ← 回到裁罰、工安與司法案件
    </NuxtLink>

    <header class="guide-head">
      <h1>紀錄資料使用說明書</h1>
      <p class="guide-lead">
        本頁說明「排碳大戶觀測站」如何將政府公開之環境裁罰、勞動裁罰、工安職災與司法裁判書串接至列管排碳大戶，並解釋站內關鍵名詞、法令選取界線與完整篩選法條清單，協助使用者正確解讀各項數字與圖表。
      </p>

      <nav class="guide-toc" aria-label="說明書章節導覽">
        <NuxtLink
          v-for="item in TOC_ITEMS"
          :key="item.id"
          :to="{ hash: `#${item.id}` }"
          class="guide-toc-pill"
          @click="scrollToSection(item.id)"
        >
          {{ item.label }}
        </NuxtLink>
      </nav>
    </header>

    <section id="matching" class="guide-sec">
      <h2>一、資料串接與收錄原則</h2>

      <div class="detail-card guide-card">
        <div class="guide-block">
          <h3>名單範圍與企業歸戶單位</h3>
          <p>
            本網站追蹤環境部「事業應盤查登錄及查驗溫室氣體排放量之排放源」列管之排碳大戶企業，涵蓋化石燃料燃燒直接排放達年排 2.5 萬公噸二氧化碳當量，以及直接排放加上用電間接排放達 2.5 萬公噸二氧化碳當量之製造業。資料以單一法人之統一編號為歸戶單位；若同一企業集團下有多家獨立子公司，各自列計於所屬法人名下，集團層級統計需另行彙整。
          </p>
        </div>

        <div class="guide-block">
          <h3>比對方式：統一編號為主、曾用名稱與廠區名稱為輔</h3>
          <ul class="guide-list">
            <li>
              <strong>統一編號與管制事業編號為主</strong>：環境裁罰優先以環境部列管廠區管制編號（含人工覆核補登之廠區適用期間）與企業統一編號（含分公司與廠區統編）比對，並排除裁處對象屬名單外法人之紀錄；重大職災與職場重大災害檢查訊息亦優先比對事業單位與業主之統一編號。
            </li>
            <li>
              <strong>登記全稱與曾用名稱輔助比對</strong>：勞動裁罰與職安法裁處開放資料集未揭露統一編號，僅提供事業單位名稱。本站以公司登記全稱開頭相符比對，並輔以企業改名前之「曾用名稱」及人工核對確認之名稱別名補抓；司法院裁判書則以公司登記全稱與舊名檢索全文，並逐篇判讀確認企業於案中之角色。
            </li>
            <li>
              <strong>承攬商事故之廠區名稱補抓規則與限制</strong>：於職安署重大職業災害公開網中，若某筆事故之「事業單位」與「業主」皆未命中追蹤企業，程式會進一步檢視「場所（肇災處）」欄位是否含有追蹤企業全稱或核對後之廠區別名，以補抓承攬商在企業廠區內發生之重大工安事故。此作法僅適用於原始資料明確記載廠區名稱者；若原紀錄僅載明簡稱、路名或工業區名稱而無法唯一對應，為避免誤計不納入，若同一欄位出現兩家以上企業名稱則轉由人工覆核。
            </li>
          </ul>
        </div>

        <div class="guide-block">
          <h3>收錄期間與現行公開紀錄原則</h3>
          <p>
            本網站統一呈現 <strong>2016 年起</strong>之案件紀錄（各政府資料集實際建置與公開起始年份不同，例如重大職災自 2018 年起、《勞工職業災害保險及保護法》自 2022 年 5 月施行、職場重大災害檢查訊息自 2024 年起）。本站僅反映各政府機關<strong>現行公開</strong>之資料；若原始機關因訴願撤銷、行政更正或其他原因自公開資料集撤下某筆處分，本網站於下次自動同步時亦一併移除，不另行保留或加註已撤下案件。
          </p>
        </div>

        <div class="guide-block">
          <h3>各資料來源最新變動與檢索日期</h3>
          <p class="guide-subnote">
            <template v-if="dates['資料同步至']">每日自動同步管線最近一次檢查日期為 <strong>{{ dates['資料同步至'] }}</strong>；</template>下表顯示各來源最近一次有資料變動（或週期檢索）的日期，完整原始機關資料集連結請見<NuxtLink :to="{ path: '/data-source/', hash: '#records-data-source' }">資料來源說明頁</NuxtLink>。
          </p>
          <div class="guide-dates">
            <div v-for="row in fetchDates" :key="row.source" class="guide-date-row">
              <div class="guide-date-main">
                <span class="guide-tag">{{ row.category }}</span>
                <span class="guide-date-src">{{ row.source }}</span>
              </div>
              <div class="guide-date-meta">
                <span class="guide-date-cadence">{{ row.cadence }}</span>
                <span class="guide-mono">{{ row.dateText }}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section id="definitions" class="guide-sec">
      <h2>二、關鍵名詞與欄位定義</h2>

      <div class="guide-def-grid">
        <div class="detail-card guide-def-card">
          <h3>「重大職災檢查次數」（職場重大災害檢查訊息）</h3>
          <p>
            「職場重大災害檢查」<strong>並非法律專有名詞</strong>，而是勞動部職業安全衛生署於公開查詢網頁自訂的資訊分類，用來公布重大災害發生後經勞動檢查並開立罰鍰或處分的紀錄。實務上，部分工安意外雖未造成法定死傷而未列入「重大職業災害公開網」，但仍會因勞動檢查處分而出現在此名單，本站納入該來源以補足廠場工安風險的觀察面向。
          </p>
          <p>
            由於職場重大災害檢查訊息所列處分多同時存在於勞動部「違反職業安全衛生法裁處」資料集，本站會依處分字號與處分資訊合併去重，並在對應的職安法裁處紀錄上加註「職場重大災害檢查」標記。因此，<strong>「職場重大災害檢查次數」已包含在「職安法裁處」總次數內，不重複累加</strong>。另本站依災害發生日期將重大職災與職安法裁處互相對應標註；目前僅職場重大災害檢查處分與 2026 年 7 月起公告之職安法裁處載有災害發生日期，其餘較早裁處無法自動對應。
          </p>
        </div>

        <div class="detail-card guide-def-card">
          <h3>重大職災：業主與承攬商歸責界線</h3>
          <p>
            為清楚區分法定雇主責任與承攬關係管理責任，本站將「<strong>本企業為事業單位之重大職災</strong>」與「<strong>廠區內承攬商事故</strong>」分開列計、絕不重複併算。總表之「重大職災」欄位僅統計本企業自身為法定事業單位之案件；承攬商於本企業廠區或承攬工程發生之重大職災，則另列於各企業工安與職災頁面之「承攬商事故」摘要欄、時間軸、明細清單與下載檔。
          </p>
          <dl class="guide-dl">
            <div class="guide-dl-item">
              <dt>事業單位</dt>
              <dd>事故罹災勞工之法定雇主。若本企業為事業單位（包含同時身兼事業單位與業主），計入「本企業重大職災」。</dd>
            </div>
            <div class="guide-dl-item">
              <dt>業主</dt>
              <dd>發包工程或交付承攬之原事業單位／業主。當承攬商為事業單位、本企業為業主時，歸類為「承攬商事故」。</dd>
            </div>
            <div class="guide-dl-item">
              <dt>肇災場所</dt>
              <dd>原始資料未將本企業列為事業單位或業主，但「場所（肇災處）」明確指向本企業廠區者，亦歸類為「承攬商事故」。</dd>
            </div>
          </dl>
        </div>

        <div class="detail-card guide-def-card">
          <h3>「未公開裁罰金額」與「未處罰鍰」之區別</h3>
          <p>
            政府開放資料揭露罰鍰金額的時間點各異：《勞動基準法》<strong>2020 年 6 月以前</strong>、《性別平等工作法》<strong>2024 年 3 月以前</strong>的勞動部公開資料均未刊載裁罰金額；職安署「職場重大災害檢查訊息」多數紀錄亦未公開金額，部分職安法裁處紀錄同樣缺漏金額欄位。
          </p>
          <p>
            當篩選期間包含未公開金額的紀錄時，表格與摘要加總旁會標註「<strong>含 N 筆未公開</strong>」（若區間內全數未公開，則顯示「<strong>未公開</strong>」而非 0 元），代表該數值僅為已公開部分之小計，實際罰鍰總額可能更高。於年度長條折線複合圖中，若該年度<strong>全數</strong>案件皆未公開金額，罰鍰折線會於該年<strong>斷線</strong>且不繪製圓點；若該年度<strong>部分</strong>案件未公開金額，則以<strong>空心圓點</strong>標示已公開小計，並於背景加上斜線底紋與年度星號註記。
          </p>
          <p>
            上述「未公開裁罰金額」應與環境裁罰中的「<strong>未處罰鍰（0 元）</strong>」區分：環境部裁處資料中金額為 0 元，代表主管機關確實未課處罰鍰（例如改處限期改善、命停工、按日連續處罰前之行政處分或註記「案件廢止」等），屬於已公開且實際罰鍰為 0 元之處分。
          </p>
        </div>

        <div class="detail-card guide-def-card">
          <h3>司法案件：為何僅收錄刑事判決與審級說明</h3>
          <p>
            本網站司法案件專區<strong>僅收錄刑事判決，不納入行政訴訟</strong>。原因在於行政訴訟屬於企業不服行政處分而提起的權利救濟程序；實務上行政法院撤銷原處分時，常命行政機關「另為適法之處分」，並不當然等同企業無違規。若將行政訴訟與行政裁罰並列計數，容易讓讀者將救濟行為誤讀為新增違法次數。所有行政裁罰之最終效力皆回歸環境部與勞動部裁罰資料呈現——原處分若經撤銷並自官方資料集下架，本站即同步移除。
          </p>
          <p>
            同一件刑事訴訟歷經第一審、上訴審、更審、再審之多份判決與裁定，均依前審案號與全文比對合併為<strong>一案</strong>計算。「<strong>最高審級法院</strong>」欄位依審級由高至低排序（最高法院＞高等法院及智慧財產及商業法院＞地方法院），同審級再依法院名稱筆畫排序。「<strong>最新裁判日</strong>」為本站檢索到該案最後一份裁判書之日期，<strong>不代表案件已經定讞</strong>（案件仍可能處於上訴或發回更審階段）。此外，「訴願」屬於行政機關內部之行政救濟前置程序，並非法院審級，不會出現在司法院裁判書系統中。
          </p>
          <p>
            企業於案中屬「公司為被害人」（如員工侵占、營業秘密遭竊）、「僅提及」（出現在他人案件中，如被害地主或產源）或「角色不確定」者，預設不計入案件統計，但可於篩選列勾選檢視，並完整收錄於下載檔供核對。
          </p>
        </div>

        <div class="detail-card guide-def-card guide-def-wide">
          <h3>氣候指標常見欄位補充</h3>
          <dl class="guide-dl guide-dl-three">
            <div class="guide-dl-item">
              <dt>用電大戶再生能源設置義務</dt>
              <dd>依《一定契約容量以上之電力用戶應設置再生能源發電設備管理辦法》，契約容量達 5,000 瓩以上之用電大戶須於 2025 年前完成相當於契約容量 10% 之再生能源設置義務。本站檢視企業永續報告書是否聲明達成該項 10% 法定義務。</dd>
            </div>
            <div class="guide-dl-item">
              <dt>近三年能源密集度變化率</dt>
              <dd>以企業能源總消耗量除以總營收計算能源密集度，呈現 2022 至 2024 年之平均年變化率；數值為負代表單位營收耗能降低、能效改善，為正則代表耗能上升。</dd>
            </div>
            <div class="guide-dl-item">
              <dt>預期碳費</dt>
              <dd>依各企業 2025 年溫室氣體排放量，逐廠按一般費率每公噸新台幣 300 元試算（依規定套用高碳洩漏風險事業 0.2 係數或 2.5 萬公噸免徵額），尚未計入提出自主減量計畫後之優惠費率。</dd>
            </div>
          </dl>
          <p class="guide-more-link">
            十項氣候績效指標之完整定義、評估流程與評級標準，請見<NuxtLink to="/methodology/">氣候績效指標方法論</NuxtLink>。
          </p>
        </div>
      </div>
    </section>

    <section id="law-selection" class="guide-sec">
      <h2>三、法令選取與排除原因</h2>

      <div class="detail-card guide-card">
        <div class="guide-block">
          <h3>勞動裁罰為何選取三部核心法規</h3>
          <p>
            本站「勞動裁罰」聚焦與大型製造業日常勞動條件、職場平權及職災保障最直接相關之三部法律：<strong>《勞動基準法》</strong>（工資、工時、休假、退休與職災補償）、<strong>《性別平等工作法》</strong>（2023 年以前稱《性別工作平等法》，涵蓋性騷擾防治及產假、生理假、育嬰留職停薪、家庭照顧假等保障）與<strong>《勞工職業災害保險及保護法》</strong>（2022 年 5 月施行，規範職災投保義務與職災勞工傷病假保護）。
          </p>
          <p>
            至於違反<strong>《職業安全衛生法》</strong>之裁罰，因實務上高度關聯廠區設施安全、危險性機械作業與重大工安事故，本站將其獨立歸入「工安與職災」專區與重大職災紀錄並列呈現，方便使用者對照工安違規與職災發生情形，避免與一般勞動條件裁罰混算。
          </p>
        </div>

        <div class="guide-block">
          <h3>為何排除《勞工退休金條例》等其他勞動法規</h3>
          <p>
            勞動部另公開《勞工退休金條例》等法規之違反名單，惟該類紀錄大多源自滯納金或行政繳費逾期等程序問題，與工時過長、欠發加班費、性騷擾防治失職等實質侵害勞工權益之情節性質不同。其餘部分勞動法規（如大量解僱勞工保護法等）於排碳大戶名單企業中的裁罰件數極少，故暫不納入總表統計，以維持跨企業比較之指標鑑別度與版面清晰度。
          </p>
        </div>
      </div>
    </section>

    <section id="law-list" class="guide-sec">
      <h2>四、完整篩選法條清單</h2>
      <p class="guide-sec-lead">
        以下法規與條文摘要直接與本網站介面提示及篩選邏輯同步，確保說明內容與站內實際資料一致。
      </p>

      <nav class="guide-subnav" aria-label="法條清單分類導覽">
        <NuxtLink
          v-for="item in lawSubNav"
          :key="item.id"
          :to="{ hash: `#${item.id}` }"
          class="guide-subnav-pill"
          @click="scrollToSection(item.id)"
        >
          {{ item.label }}
        </NuxtLink>
      </nav>

      <div id="laws-env" class="detail-card guide-law-card">
        <div class="guide-law-head">
          <h3>環境裁罰法規</h3>
          <span class="guide-mono">{{ envLaws.length }} 部法規與辦法</span>
        </div>
        <p class="guide-law-intro">
          涵蓋環境部列管事業污染源裁處資料中涉及空氣污染、水污染、廢棄物、毒性及關注化學物質、土壤及地下水污染、噪音與環境影響評估等七類之主要法律、辦法與自治條例。
        </p>
        <div class="guide-law-rows">
          <div v-for="item in envLaws" :key="item.name" class="guide-law-row">
            <div class="guide-law-name">{{ item.name }}</div>
            <div class="guide-law-desc">{{ item.description }}</div>
          </div>
        </div>
      </div>

      <div id="laws-lab" class="detail-card guide-law-card">
        <div class="guide-law-head">
          <h3>勞動裁罰法規與條文摘要</h3>
          <span class="guide-mono">{{ labActs.length }} 部法規・{{ totalLabArticles }} 條常見條文</span>
        </div>
        <p class="guide-law-intro">
          以下列出本站收錄的三部勞動法規，以及企業裁罰明細中常見之 {{ totalLabArticles }} 條條文白話摘要與全國法規資料庫原文連結。
        </p>

        <div class="guide-act-grid">
          <div v-for="act in labActs" :key="act.name" class="guide-act-item">
            <div class="guide-act-title">{{ act.name }}</div>
            <p class="guide-act-desc">{{ act.description }}</p>
          </div>
        </div>

        <div v-for="group in labArticleGroups" :key="group.law" class="guide-art-group">
          <div class="guide-art-group-head">
            <h4>
              {{ group.law }}
              <span v-if="group.renamedNote" class="guide-rename-note">（{{ group.renamedNote }}）</span>
            </h4>
            <span class="guide-mono">{{ group.items.length }} 條</span>
          </div>
          <div class="guide-art-rows">
            <div v-for="item in group.items" :key="item.article" class="guide-art-row">
              <div class="guide-art-name">
                <span>{{ item.article }}</span>
                <span v-if="item.renamedNote" class="guide-art-rename">{{ item.renamedNote }}</span>
              </div>
              <div class="guide-law-desc">{{ item.description }}</div>
              <div class="guide-art-link">
                <a
                  v-if="item.url"
                  :href="item.url"
                  target="_blank"
                  rel="noopener noreferrer"
                >全國法規資料庫 ↗</a>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div id="laws-osh" class="detail-card guide-law-card">
        <div class="guide-law-head">
          <h3>工安與職安法重點條文</h3>
          <span class="guide-mono">{{ oshLaws.length }} 條主法條文・{{ oshSubRules.length }} 項常見子法</span>
        </div>
        <p class="guide-law-intro">
          工安與職災專區之職安法裁處清單涵蓋下列《職業安全衛生法》重點條文與相關安全衛生子法。
        </p>
        <div class="guide-law-rows">
          <div v-for="item in oshLaws" :key="item.name" class="guide-law-row">
            <div class="guide-law-name">{{ item.name }}</div>
            <div class="guide-law-desc">{{ item.description }}</div>
          </div>
        </div>
        <div class="guide-osh-sub">
          <h4>常見相關子法與標記說明</h4>
          <div class="guide-law-rows">
            <div v-for="rule in oshSubRules" :key="rule.name" class="guide-law-row">
              <div class="guide-law-name">{{ rule.name }}</div>
              <div class="guide-law-desc">{{ rule.description }}</div>
            </div>
          </div>
          <p v-if="oshFallbackNote" class="guide-subnote">
            註：若原始資料僅標示「職業安全衛生法」而條號寫法不一，{{ oshFallbackNote }}。
          </p>
        </div>
      </div>

      <div id="laws-jud" class="detail-card guide-law-card">
        <div class="guide-law-head">
          <h3>司法刑事案件涵蓋法規</h3>
          <span class="guide-mono">{{ judLawGroups.length }} 大刑事類別</span>
        </div>
        <p class="guide-law-intro">
          依司法院裁判書系統之刑事裁判書案由與全文檢索，按涉案法規歸為環境刑事、勞動刑事與誠信法遵刑事三類。
        </p>
        <div class="guide-jud-grid">
          <div v-for="group in judLawGroups" :key="group.category" class="guide-jud-card">
            <div class="guide-jud-head">
              <span class="guide-jud-dot" :style="{ backgroundColor: group.color }" />
              <h4>{{ group.category }}</h4>
              <span class="guide-mono">{{ group.scopeLabel }}</span>
            </div>
            <p class="guide-jud-summary">{{ group.summary }}</p>
            <ul class="guide-jud-list">
              <li v-for="statute in group.statutes" :key="statute">
                {{ statute }}
              </li>
            </ul>
            <p v-if="group.note" class="guide-jud-note">
              {{ group.note }}
            </p>
          </div>
        </div>
      </div>
    </section>

    <footer class="guide-foot">
      <NuxtLink to="/records/">← 回到裁罰、工安與司法案件總表</NuxtLink>
      <NuxtLink :to="{ path: '/data-source/', hash: '#records-data-source' }">檢視資料來源與原始開放資料集連結 →</NuxtLink>
    </footer>
  </article>
</template>

<style scoped>
.guide {
  min-width: 0;
  color: var(--color-text-primary);
}

.guide-head {
  padding-bottom: 24px;
  border-bottom: 1px solid var(--color-bg-border);
}

.guide-head h1 {
  font-size: 28px;
  font-weight: 700;
  line-height: 1.35;
  letter-spacing: -0.015em;
  color: var(--color-text-primary);
  margin: 0 0 12px;
}

.guide-lead {
  max-width: 56rem;
  font-size: 16px;
  line-height: 1.9;
  color: var(--color-text-secondary);
  margin: 0 0 20px;
}

.guide-toc {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 10px;
}

.guide-toc-pill {
  display: inline-flex;
  align-items: center;
  padding: 7px 14px;
  border-radius: 999px;
  background: var(--color-bg-surface);
  border: 1px solid var(--color-bg-border);
  font-size: 13.5px;
  font-weight: 500;
  color: var(--color-text-secondary);
  text-decoration: none;
  transition: color 0.15s, border-color 0.15s, background-color 0.15s;
}

.guide-toc-pill:hover {
  color: var(--color-green-mint);
  border-color: var(--color-green-forest);
  background: var(--color-bg-elevated);
}

.guide-sec {
  margin-top: 36px;
  scroll-margin-top: 80px;
}

.guide-sec h2 {
  font-size: 20px;
  font-weight: 700;
  line-height: 1.4;
  color: var(--color-text-primary);
  border-left: 4px solid var(--color-green-mint);
  padding-left: 12px;
  margin: 0 0 16px;
}

.guide-sec-lead {
  font-size: 16px;
  line-height: 1.85;
  color: var(--color-text-secondary);
  margin: 0 0 14px;
}

.guide-card {
  padding: 24px;
  display: flex;
  flex-direction: column;
  gap: 22px;
}

.guide-block {
  padding-bottom: 22px;
  border-bottom: 1px solid var(--color-bg-border);
}

.guide-block:last-child {
  padding-bottom: 0;
  border-bottom: 0;
}

.guide-block h3,
.guide-def-card h3 {
  font-size: 16px;
  font-weight: 700;
  line-height: 1.45;
  color: var(--color-green-mint);
  margin: 0 0 10px;
}

.guide-block p,
.guide-def-card p {
  font-size: 16px;
  line-height: 1.9;
  color: var(--color-text-secondary);
  margin: 0 0 10px;
}

.guide-block p:last-child,
.guide-def-card p:last-child {
  margin-bottom: 0;
}

.guide-block strong,
.guide-def-card strong {
  color: var(--color-text-primary);
  font-weight: 600;
}

.guide-list {
  margin: 0;
  padding-left: 20px;
  list-style: disc;
  display: flex;
  flex-direction: column;
  gap: 10px;
  font-size: 16px;
  line-height: 1.85;
  color: var(--color-text-secondary);
}

.guide-list li::marker {
  color: var(--color-green-spring);
}

.guide-subnote {
  font-size: 13.5px;
  line-height: 1.8;
  color: var(--color-text-muted);
  margin: 10px 0 12px;
}

.guide-dates {
  display: flex;
  flex-direction: column;
  border: 1px solid var(--color-bg-border);
  border-radius: 10px;
  overflow: hidden;
  background: var(--color-bg-base);
}

.guide-date-row {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 6px 16px;
  padding: 10px 14px;
  border-bottom: 1px solid var(--color-bg-border);
  font-size: 13.5px;
}

.guide-date-row:last-child {
  border-bottom: 0;
}

.guide-date-main {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.guide-tag {
  display: inline-flex;
  align-items: center;
  padding: 2px 8px;
  border-radius: 6px;
  background: var(--color-bg-overlay);
  color: var(--color-green-mint);
  font-size: 13px;
  font-weight: 500;
  white-space: nowrap;
}

.guide-date-src {
  color: var(--color-text-primary);
  font-weight: 500;
}

.guide-date-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 12px;
}

.guide-date-cadence {
  font-size: 13px;
  color: var(--color-text-muted);
  white-space: nowrap;
}

.guide-mono {
  font-family: 'IBM Plex Mono', 'Cascadia Code', monospace;
  font-size: 13px;
  color: var(--color-text-secondary);
}

.guide-def-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
}

.guide-def-card {
  padding: 22px 24px;
  display: flex;
  flex-direction: column;
}

.guide-def-wide {
  grid-column: 1 / -1;
}

.guide-dl {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin: 12px 0 0;
}

.guide-dl-three {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14px;
  margin-top: 6px;
}

.guide-dl-item {
  padding: 12px 14px;
  border-radius: 8px;
  background: var(--color-bg-elevated);
  border: 1px solid var(--color-bg-border);
}

.guide-dl-item dt {
  font-size: 14.5px;
  font-weight: 700;
  color: var(--color-text-primary);
  margin-bottom: 4px;
}

.guide-dl-item dd {
  margin: 0;
  font-size: 13.5px;
  line-height: 1.8;
  color: var(--color-text-secondary);
}

.guide-more-link {
  margin-top: 14px !important;
  font-size: 14.5px !important;
}

.guide-subnav {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 18px;
}

.guide-subnav-pill {
  display: inline-flex;
  align-items: center;
  padding: 6px 12px;
  border-radius: 8px;
  background: var(--color-bg-elevated);
  border: 1px solid var(--color-bg-border);
  font-size: 13.5px;
  color: var(--color-text-secondary);
  text-decoration: none;
  transition: color 0.15s, border-color 0.15s;
}

.guide-subnav-pill:hover {
  color: var(--color-green-mint);
  border-color: var(--color-green-forest);
}

.guide-law-card {
  padding: 24px;
  margin-bottom: 18px;
  scroll-margin-top: 80px;
}

.guide-law-card:last-child {
  margin-bottom: 0;
}

.guide-law-head {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: baseline;
  gap: 8px 16px;
  padding-bottom: 12px;
  margin-bottom: 12px;
  border-bottom: 1px solid var(--color-bg-border);
}

.guide-law-head h3 {
  font-size: 17px;
  font-weight: 700;
  color: var(--color-text-primary);
  margin: 0;
}

.guide-law-intro {
  font-size: 14.5px;
  line-height: 1.8;
  color: var(--color-text-secondary);
  margin: 0 0 16px;
}

.guide-law-rows {
  display: flex;
  flex-direction: column;
  border: 1px solid var(--color-bg-border);
  border-radius: 10px;
  overflow: hidden;
  background: var(--color-bg-base);
}

.guide-law-row {
  display: grid;
  grid-template-columns: minmax(13rem, 18rem) minmax(0, 1fr);
  gap: 6px 18px;
  padding: 11px 14px;
  border-bottom: 1px solid var(--color-bg-border);
  align-items: baseline;
}

.guide-law-row:last-child {
  border-bottom: 0;
}

.guide-law-name {
  font-size: 13.5px;
  font-weight: 600;
  color: var(--color-text-primary);
  line-height: 1.65;
  overflow-wrap: anywhere;
}

.guide-law-desc {
  font-size: 13.5px;
  line-height: 1.8;
  color: var(--color-text-secondary);
  min-width: 0;
}

.guide-act-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
  margin-bottom: 20px;
}

.guide-act-item {
  padding: 14px 16px;
  border-radius: 10px;
  background: var(--color-bg-elevated);
  border: 1px solid var(--color-bg-border);
}

.guide-act-title {
  font-size: 14.5px;
  font-weight: 700;
  color: var(--color-green-mint);
  margin-bottom: 6px;
}

.guide-act-desc {
  font-size: 13.5px;
  line-height: 1.8;
  color: var(--color-text-secondary);
  margin: 0;
}

.guide-art-group {
  margin-top: 18px;
}

.guide-art-group-head {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: baseline;
  gap: 6px 12px;
  margin-bottom: 8px;
}

.guide-art-group-head h4,
.guide-osh-sub h4 {
  font-size: 14.5px;
  font-weight: 700;
  color: var(--color-text-primary);
  margin: 0;
}

.guide-rename-note {
  font-size: 13px;
  font-weight: 400;
  color: var(--color-text-muted);
}

.guide-art-rows {
  display: flex;
  flex-direction: column;
  border: 1px solid var(--color-bg-border);
  border-radius: 10px;
  overflow: hidden;
  background: var(--color-bg-base);
}

.guide-art-row {
  display: grid;
  grid-template-columns: minmax(12rem, 15.5rem) minmax(0, 1fr) auto;
  gap: 6px 16px;
  padding: 11px 14px;
  border-bottom: 1px solid var(--color-bg-border);
  align-items: baseline;
}

.guide-art-row:last-child {
  border-bottom: 0;
}

.guide-art-name {
  display: flex;
  flex-direction: column;
  gap: 2px;
  font-size: 13.5px;
  font-weight: 600;
  color: var(--color-text-primary);
  line-height: 1.6;
}

.guide-art-rename {
  font-size: 12px;
  font-weight: 400;
  color: var(--color-text-muted);
}

.guide-art-link {
  white-space: nowrap;
  font-size: 13.5px;
}

.guide-osh-sub {
  margin-top: 20px;
}

.guide-osh-sub h4 {
  margin-bottom: 10px;
}

.guide-jud-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14px;
}

.guide-jud-card {
  padding: 16px 18px;
  border-radius: 10px;
  background: var(--color-bg-elevated);
  border: 1px solid var(--color-bg-border);
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.guide-jud-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.guide-jud-dot {
  width: 9px;
  height: 9px;
  border-radius: 50%;
  flex-shrink: 0;
}

.guide-jud-head h4 {
  font-size: 15px;
  font-weight: 700;
  color: var(--color-text-primary);
  margin: 0;
}

.guide-jud-head .guide-mono {
  margin-left: auto;
}

.guide-jud-summary {
  font-size: 13.5px;
  line-height: 1.75;
  color: var(--color-text-secondary);
  margin: 0;
}

.guide-jud-list {
  margin: 0;
  padding-left: 18px;
  list-style: disc;
  display: flex;
  flex-direction: column;
  gap: 5px;
  font-size: 13.5px;
  line-height: 1.7;
  color: var(--color-text-primary);
}

.guide-jud-list li::marker {
  color: var(--color-green-spring);
}

.guide-jud-note {
  margin: auto 0 0;
  padding-top: 10px;
  border-top: 1px solid var(--color-bg-border);
  font-size: 13px;
  line-height: 1.75;
  color: var(--color-text-muted);
}

.guide-foot {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 12px 24px;
  margin-top: 36px;
  padding-top: 20px;
  border-top: 1px solid var(--color-bg-border);
  font-size: 14.5px;
}

@media (max-width: 1024px) {
  .guide-def-grid,
  .guide-dl-three,
  .guide-act-grid,
  .guide-jud-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 720px) {
  .guide-law-row,
  .guide-art-row {
    grid-template-columns: 1fr;
    gap: 4px;
  }

  .guide-art-link {
    margin-top: 4px;
  }
}

@media (max-width: 640px) {
  .guide-head h1 {
    font-size: 24px;
  }

  .guide-card,
  .guide-def-card,
  .guide-law-card {
    padding: 16px;
  }
}
</style>
