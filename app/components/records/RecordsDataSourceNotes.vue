<script setup lang="ts">
import datesData from '#records-data/dates.json'
import type { JudCategory, RecordsDates } from '~/types/records'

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

const dates = datesData as RecordsDates

const formatDateValue = (value: string | undefined): string => value || '尚未載入'

const fetchDates = computed<FetchDateRow[]>(() => {
  const d = dates
  const envDate = d['環境裁處']['擷取日期']
    ? `${d['環境裁處']['擷取日期']}${d['環境裁處']['最新裁處日期'] ? `（裁處時間至 ${d['環境裁處']['最新裁處日期']}）` : ''}`
    : '尚未載入'
  const pacsLatest = [d['重大職災']['擷取日期'], d['重大職災網頁']['擷取日期']].filter(Boolean).sort().at(-1)
  return [
    { category: '環境裁罰', source: '環境部：列管事業污染源裁處資料', cadence: '每日更新', dateText: envDate },
    { category: '勞動裁罰', source: '勞動部：違反勞動基準法裁處資料', cadence: '每日更新', dateText: formatDateValue(d['勞基法裁處']['擷取日期']) },
    { category: '勞動裁罰', source: '勞動部：違反性別平等工作法裁處資料', cadence: '每日更新', dateText: formatDateValue(d['性工法裁處']['擷取日期']) },
    { category: '勞動裁罰', source: '勞動部：違反勞工職業災害保險及保護法裁處資料', cadence: '每日更新', dateText: formatDateValue(d['職災保險法裁處']['擷取日期']) },
    { category: '工安與職災', source: '勞動部：違反職業安全衛生法裁處資料', cadence: '每日更新', dateText: formatDateValue(d['職安法裁處']['擷取日期']) },
    { category: '工安與職災', source: '職安署：重大職業災害公開網', cadence: '每週更新', dateText: formatDateValue(pacsLatest) },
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
</script>

<template>
  <section id="records-data-source" class="dl-src">
    <h2>
      裁罰、工安與司法案件資料來源與說明
    </h2>
    <p>
      本網站收錄名單企業 <strong>2016 年起</strong>之現行公開紀錄；若原始機關因訴願撤銷、行政更正或其他原因自公開資料集撤下某筆處分，本網站於下次自動同步時亦一併移除，不另行保留或加註已撤下案件。各來源可取得之起始年份不同，另列於下方括號內。環境部與勞動部裁處資料每日自動更新，重大職災、職場重大災害檢查與司法院裁判書每週定期更新。
    </p>

    <h3>各類別原始資料集</h3>

    <h4>環境裁罰</h4>
    <ul>
      <li>
        <a
          href="https://data.moenv.gov.tw/dataset/detail/EMS_P_46"
          target="_blank"
          rel="noopener noreferrer"
        >環境部：列管事業污染源裁處資料</a>（資料集 2010 年起；本站收錄 2016 年起）
      </li>
    </ul>
    <p>
      涵蓋列管事業污染源之空氣污染、水污染、廢棄物、毒性及關注化學物質、土壤及地下水污染、噪音與環境影響評估七類裁處，包含未處罰鍰及註記「案件廢止」之處分；按日連續處罰每日各計一次。
    </p>

    <h4>勞動裁罰</h4>
    <ul>
      <li>
        <a
          href="https://data.gov.tw/dataset/109896"
          target="_blank"
          rel="noopener noreferrer"
        >勞動部：違反勞動基準法裁處資料</a>（2011 年起）
      </li>
      <li>
        <a
          href="https://data.gov.tw/dataset/109897"
          target="_blank"
          rel="noopener noreferrer"
        >勞動部：違反性別平等工作法裁處資料</a>（2014 年起）
      </li>
      <li>
        <a
          href="https://data.gov.tw/dataset/156800"
          target="_blank"
          rel="noopener noreferrer"
        >勞動部：違反勞工職業災害保險及保護法裁處資料</a>（2022 年 5 月起）
      </li>
    </ul>
    <p>
      收錄與大型製造業日常勞動條件最直接相關之《勞動基準法》、《性別平等工作法》（2023 年以前稱《性別工作平等法》）與《勞工職業災害保險及保護法》裁處（公布依據分別為各該法第 80 條之 1、第 38 條之 1 及第 100 條）。違反《職業安全衛生法》紀錄另列於「工安與職災」。
    </p>

    <h4>工安與職災</h4>
    <ul>
      <li>
        <a
          href="https://data.gov.tw/dataset/155978"
          target="_blank"
          rel="noopener noreferrer"
        >勞動部：違反職業安全衛生法裁處資料</a>（2014 年起；公布依據為職業安全衛生法第 49 條）
      </li>
      <li>
        <a
          href="https://data.gov.tw/dataset/126835"
          target="_blank"
          rel="noopener noreferrer"
        >職業安全衛生署：重大職業災害公開網</a>（含<a
          href="https://pacs.osha.gov.tw/2875/"
          target="_blank"
          rel="noopener noreferrer"
        >公開查詢網頁</a>，2018 年起）
      </li>
      <li>
        <a
          href="https://toshms.osha.gov.tw/Disaster/Content/DisasterList"
          target="_blank"
          rel="noopener noreferrer"
        >職業安全衛生署：職場重大災害檢查訊息</a>（處分 2024 年起）
      </li>
    </ul>
    <p>
      「職安法裁處」與「重大職災」分別統計。為區分法定雇主與承攬關係責任，企業本身為事業單位之重大職災，與承攬商於企業廠區內發生之重大職災（業主或肇災場所為該企業）分開列計、不重複併算；承攬商事故單獨列於各企業頁面之承攬商事故欄位、明細清單與下載檔，並標示本企業在事故中之身分（事業單位、業主或肇災場所）。
    </p>

    <h4>司法案件</h4>
    <ul>
      <li>
        <a
          href="https://judgment.judicial.gov.tw/FJUD/default.aspx"
          target="_blank"
          rel="noopener noreferrer"
        >司法院：裁判書系統</a>（2016 年起之刑事裁判書）
      </li>
    </ul>
    <p>
      僅收錄刑事判決，依涉案法規分為環境刑事、勞動刑事與誠信法遵刑事三類（不包含行政訴訟，行政裁罰結果請見各裁罰頁籤）；同一件訴訟之各審級判決與裁定合併為一案，「最新裁判日」不代表案件已定讞。下載檔收錄所有檢索到之刑事案件，其中公司為被害人或僅於他人案件中被提及者，網站預設不計入統計。
    </p>

    <h3>資料串接與更新頻率</h3>

    <h4>名單範圍與企業歸戶單位</h4>
    <p>
      本網站追蹤環境部「事業應盤查登錄及查驗溫室氣體排放量之排放源」列管之排碳大戶企業，涵蓋化石燃料燃燒直接排放達年排 2.5 萬公噸二氧化碳當量，以及直接排放加上用電間接排放達 2.5 萬公噸二氧化碳當量之製造業。資料以單一法人之統一編號為歸戶單位；若同一企業集團下有多家獨立子公司，各自列計於所屬法人名下，集團層級統計需另行彙整。
    </p>

    <h4>比對方式：統一編號為主、曾用名稱與廠區名稱為輔</h4>
    <ul>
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

    <h4>各資料來源最新變動與檢索日期</h4>
    <p class="dl-subnote">
      <template v-if="dates['資料同步至']">每日自動同步管線最近一次檢查日期為 <strong>{{ dates['資料同步至'] }}</strong>；</template>下表顯示各來源最近一次有資料變動（或週期檢索）的日期。
    </p>
    <div class="dl-dates">
      <div v-for="row in fetchDates" :key="row.source" class="dl-date-row">
        <div class="dl-date-main">
          <span class="dl-tag">{{ row.category }}</span>
          <span class="dl-date-src">{{ row.source }}</span>
        </div>
        <div class="dl-date-meta">
          <span class="dl-date-cadence">{{ row.cadence }}</span>
          <span class="dl-mono">{{ row.dateText }}</span>
        </div>
      </div>
    </div>

    <h3>關鍵名詞與欄位定義</h3>

    <h4>「職場重大災害檢查」次數</h4>
    <p>
      「職場重大災害檢查」並非法律專有名詞，而是勞動部職業安全衛生署於公開查詢網頁自訂的資訊分類，用來公布重大災害發生後經勞動檢查並開立罰鍰或處分的紀錄。實務上，部分工安意外雖未造成法定死傷而未列入「重大職業災害公開網」，但仍會因勞動檢查處分而出現在此名單，本站納入該來源以補足廠場工安風險的觀察面向。
    </p>
    <p>
      由於職場重大災害檢查訊息所列處分多同時存在於勞動部「違反職業安全衛生法裁處」資料集，本站會依處分字號與處分資訊合併去重，並在對應的職安法裁處紀錄上加註「職場重大災害檢查」標記。因此，<strong>「職場重大災害檢查次數」已包含在「職安法裁處」總次數內，不重複累加</strong>。另本站依災害發生日期將重大職災與職安法裁處互相對應標註；目前僅職場重大災害檢查處分與 2026 年 7 月起公告之職安法裁處載有災害發生日期，其餘較早裁處無法自動對應。
    </p>

    <h4>重大職災：業主與承攬商歸責界線</h4>
    <p>
      總表之「重大職災」欄位僅統計本企業自身為法定事業單位之案件；承攬商於本企業廠區或承攬工程發生之重大職災，另列於各企業工安與職災頁面之「承攬商事故」欄位。
    </p>
    <ul>
      <li><strong>事業單位</strong>：事故罹災勞工之法定雇主。若本企業為事業單位（包含同時身兼事業單位與業主），計入「本企業重大職災」。</li>
      <li><strong>業主</strong>：發包工程或交付承攬之原事業單位／業主。當承攬商為事業單位、本企業為業主時，歸類為「承攬商事故」。</li>
      <li><strong>肇災場所</strong>：原始資料未將本企業列為事業單位或業主，但「場所（肇災處）」明確指向本企業廠區者，亦歸類為「承攬商事故」。</li>
    </ul>

    <h4>「未公開裁罰金額」與「未處罰鍰」之區別</h4>
    <p>
      政府開放資料揭露罰鍰金額的時間點各異：《勞動基準法》<strong>2020 年 6 月以前</strong>、《性別平等工作法》<strong>2024 年 3 月以前</strong>的勞動部公開資料均未刊載裁罰金額；職安署「職場重大災害檢查訊息」多數紀錄亦未公開金額，部分職安法裁處紀錄同樣缺漏金額欄位。
    </p>
    <p>
      當篩選期間包含未公開金額的紀錄時，表格與摘要加總旁會標註「含 N 筆未公開」（若區間內全數未公開，則顯示「未公開」而非 0 元），代表該數值僅為已公開部分之小計，實際罰鍰總額可能更高。於年度長條折線複合圖中，若該年度全數案件皆未公開金額，罰鍰折線會於該年斷線且不繪製圓點；若該年度部分案件未公開金額，則以空心圓點標示已公開小計並於年度旁加註星號。上述情形應與環境裁罰中的「<strong>未處罰鍰（0 元）</strong>」區分：環境部裁處資料中金額為 0 元，代表主管機關確實未課處罰鍰（例如改處限期改善、命停工或註記「案件廢止」等）。
    </p>

    <h4>司法案件：為何僅收錄刑事判決與審級說明</h4>
    <p>
      本網站司法案件專區<strong>僅收錄刑事判決，不納入行政訴訟</strong>。原因在於行政訴訟屬於企業不服行政處分而提起的權利救濟程序；實務上行政法院撤銷原處分時，常命行政機關「另為適法之處分」，並不當然等同企業無違規。若將行政訴訟與行政裁罰並列計數，容易讓讀者將救濟行為誤讀為新增違法次數。所有行政裁罰之最終效力皆回歸環境部與勞動部裁罰資料呈現——原處分若經撤銷並自官方資料集下架，本站即同步移除。
    </p>
    <p>
      同一件刑事訴訟歷經第一審、上訴審、更審、再審之多份判決與裁定，均依前審案號與全文比對合併為<strong>一案</strong>計算。「最高審級法院」欄位依審級由高至低排序（最高法院＞高等法院及智慧財產及商業法院＞地方法院），同審級再依法院名稱筆畫排序。「最新裁判日」為本站檢索到該案最後一份裁判書之日期，<strong>不代表案件已經定讞</strong>（案件仍可能處於上訴或發回更審階段）。此外，「訴願」屬於行政機關內部之行政救濟前置程序，並非法院審級，不會出現在司法院裁判書系統中。
    </p>

    <h3>法令選取與排除原因</h3>
    <p>
      本站「勞動裁罰」聚焦與大型製造業日常勞動條件、職場平權及職災保障最直接相關之三部法律（《勞動基準法》、《性別平等工作法》與《勞工職業災害保險及保護法》），而將《職業安全衛生法》獨立歸入「工安與職災」專區與重大職災紀錄並列呈現，方便使用者對照工安違規與職災發生情形，避免與一般勞動條件裁罰混算。
    </p>
    <p>
      勞動部另公開《勞工退休金條例》等法規之違反名單，惟該類紀錄大多源自滯納金或行政繳費逾期等程序問題，與工時過長、欠發加班費、性騷擾防治失職等實質侵害勞工權益之情節性質不同。其餘部分勞動法規（如大量解僱勞工保護法等）於排碳大戶名單企業中的裁罰件數極少，故暫不納入總表統計，以維持跨企業比較之指標鑑別度與版面清晰度。
    </p>

    <h3>完整篩選法條清單</h3>
    <p>
      以下法規與條文摘要直接與本網站介面提示及篩選邏輯同步，點擊各類別可展開完整清單。
    </p>

    <div class="dl-accordions">
      <details class="dl-acc">
        <summary class="dl-acc-sum">
          <span>環境裁罰法規</span>
          <span class="dl-mono">{{ envLaws.length }} 部法規與辦法</span>
        </summary>
        <div class="dl-acc-body">
          <p class="dl-acc-intro">
            涵蓋環境部列管事業污染源裁處資料中涉及空氣污染、水污染、廢棄物、毒性及關注化學物質、土壤及地下水污染、噪音與環境影響評估等七類之主要法律、辦法與自治條例。
          </p>
          <div class="dl-law-rows">
            <div v-for="item in envLaws" :key="item.name" class="dl-law-row">
              <div class="dl-law-name">{{ item.name }}</div>
              <div class="dl-law-desc">{{ item.description }}</div>
            </div>
          </div>
        </div>
      </details>

      <details class="dl-acc">
        <summary class="dl-acc-sum">
          <span>勞動裁罰法規與條文摘要</span>
          <span class="dl-mono">{{ labActs.length }} 部法規・{{ totalLabArticles }} 條常見條文</span>
        </summary>
        <div class="dl-acc-body">
          <p class="dl-acc-intro">
            以下列出本站收錄的三部勞動法規，以及企業裁罰明細中常見之 {{ totalLabArticles }} 條條文白話摘要與全國法規資料庫原文連結。
          </p>
          <div class="dl-law-rows dl-acts">
            <div v-for="act in labActs" :key="act.name" class="dl-law-row">
              <div class="dl-law-name">{{ act.name }}</div>
              <div class="dl-law-desc">{{ act.description }}</div>
            </div>
          </div>

          <div v-for="group in labArticleGroups" :key="group.law" class="dl-art-group">
            <div class="dl-art-head">
              <h5>
                {{ group.law }}
                <span v-if="group.renamedNote" class="dl-rename">（{{ group.renamedNote }}）</span>
              </h5>
              <span class="dl-mono">{{ group.items.length }} 條</span>
            </div>
            <div class="dl-law-rows">
              <div v-for="item in group.items" :key="item.article" class="dl-art-row">
                <div class="dl-law-name">
                  <span>{{ item.article }}</span>
                  <span v-if="item.renamedNote" class="dl-art-rename">{{ item.renamedNote }}</span>
                </div>
                <div class="dl-law-desc">{{ item.description }}</div>
                <div class="dl-art-link">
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
      </details>

      <details class="dl-acc">
        <summary class="dl-acc-sum">
          <span>工安與職安法重點條文</span>
          <span class="dl-mono">{{ oshLaws.length }} 條主法條文・{{ oshSubRules.length }} 項常見子法</span>
        </summary>
        <div class="dl-acc-body">
          <p class="dl-acc-intro">
            工安與職災專區之職安法裁處清單涵蓋下列《職業安全衛生法》重點條文與相關安全衛生子法。
          </p>
          <div class="dl-law-rows">
            <div v-for="item in oshLaws" :key="item.name" class="dl-law-row">
              <div class="dl-law-name">{{ item.name }}</div>
              <div class="dl-law-desc">{{ item.description }}</div>
            </div>
          </div>
          <h5 class="dl-subhead">常見相關子法與標記說明</h5>
          <div class="dl-law-rows">
            <div v-for="rule in oshSubRules" :key="rule.name" class="dl-law-row">
              <div class="dl-law-name">{{ rule.name }}</div>
              <div class="dl-law-desc">{{ rule.description }}</div>
            </div>
          </div>
          <p v-if="oshFallbackNote" class="dl-subnote dl-subnote-after">
            註：若原始資料僅標示「職業安全衛生法」而條號寫法不一，{{ oshFallbackNote }}。
          </p>
        </div>
      </details>

      <details class="dl-acc">
        <summary class="dl-acc-sum">
          <span>司法刑事案件涵蓋法規</span>
          <span class="dl-mono">{{ judLawGroups.length }} 大刑事類別</span>
        </summary>
        <div class="dl-acc-body">
          <p class="dl-acc-intro">
            依司法院裁判書系統之刑事裁判書案由與全文檢索，按涉案法規歸為環境刑事、勞動刑事與誠信法遵刑事三類。
          </p>
          <div class="dl-jud-groups">
            <div v-for="group in judLawGroups" :key="group.category" class="dl-jud-group">
              <div class="dl-jud-head">
                <span class="dl-jud-dot" :style="{ backgroundColor: group.color }" />
                <h5>{{ group.category }}</h5>
                <span class="dl-mono">{{ group.scopeLabel }}</span>
              </div>
              <p class="dl-jud-summary">{{ group.summary }}</p>
              <ul class="dl-jud-list">
                <li v-for="statute in group.statutes" :key="statute">
                  {{ statute }}
                </li>
              </ul>
              <p v-if="group.note" class="dl-jud-note">
                {{ group.note }}
              </p>
            </div>
          </div>
        </div>
      </details>
    </div>

    <h3>延伸追蹤模組資料來源</h3>
    <ul>
      <li>
        <strong>四大永續獎與勞動部職安衛兩獎</strong>：彙整國家永續發展獎、台灣企業永續獎（TCSA）、天下永續公民獎、遠見 ESG（2004–2026），以及勞動部「健康勞動力永續領航企業獎」與「國家職業安全衛生獎」（106–114 年）。優良單位五星獎與優良工程金安獎多屬單一廠區或工程標案，歸責規則定案前暫不納入。
      </li>
      <li>
        <strong>排碳名單歷年進出與用煤歸零</strong>：環境部溫室氣體排放歷年盤查資料（104–113 年趨勢，並明示 111 年第二批擴大納管制度斷點）、47 家退出名單初判與 32 家用煤歸零追蹤。退榜可能源於併廠換統編、分拆重組或關廠，不應直接等同於減碳成功。
      </li>
      <li>
        <strong>政府公共採購得標紀錄</strong>：串接 OpenFun 政府採購公告 API（2022–2026），僅計算「決標公告」且該事業統編實際列於得標廠商之案件（排除更正決標公告與定期彙送以免重複計算），並提供政府電子採購網原始公告連結。
      </li>
    </ul>
  </section>
</template>

<style scoped>
.dl-src {
  margin-top: 2.5rem;
  scroll-margin-top: 80px;
}

.dl-src h2 {
  font-size: 1.875rem;
  font-weight: 600;
  color: var(--color-earth-brown);
  margin-top: 2.5rem;
  margin-bottom: 1rem;
  line-height: 1.3;
  border-left: 4px solid var(--color-green-mint);
  padding-left: 1rem;
}

.dl-src h3 {
  font-size: 1.25rem;
  font-weight: 600;
  color: var(--color-earth-brown);
  margin-top: 2.25rem;
  margin-bottom: 0.75rem;
  line-height: 1.4;
}

.dl-src h4 {
  font-size: 1.0625rem;
  font-weight: 600;
  color: var(--color-text-primary);
  margin-top: 1.5rem;
  margin-bottom: 0.5rem;
  line-height: 1.45;
}

.dl-src p {
  font-size: 1rem;
  line-height: 1.75;
  color: var(--color-earth-brown);
  margin-bottom: 1.25rem;
}

.dl-src strong {
  color: var(--color-text-primary);
  font-weight: 600;
}

.dl-src ul {
  margin: 1rem 0 1.5rem 0;
  padding-left: 1.5rem;
  color: var(--color-earth-brown);
  list-style-type: disc;
}

.dl-src li {
  font-size: 1rem;
  margin-bottom: 0.75rem;
  color: var(--color-earth-brown);
  line-height: 1.75;
  padding-left: 0.5rem;
}

.dl-src li::marker {
  color: var(--color-green-spring);
  font-weight: 600;
}

.dl-subnote {
  font-size: 0.875rem;
  line-height: 1.75;
  color: var(--color-text-muted);
  margin: 0 0 0.75rem;
}

.dl-subnote-after {
  margin: 0.75rem 0 0;
}

.dl-dates {
  border-top: 1px solid var(--color-bg-border);
  border-bottom: 1px solid var(--color-bg-border);
  margin-bottom: 1.5rem;
}

.dl-date-row {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 6px 16px;
  padding: 10px 4px;
  border-bottom: 1px solid var(--color-bg-border);
  font-size: 0.875rem;
}

.dl-date-row:last-child {
  border-bottom: 0;
}

.dl-date-main {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.dl-tag {
  display: inline-flex;
  align-items: center;
  padding: 2px 8px;
  border-radius: 6px;
  background: var(--color-bg-overlay);
  color: var(--color-green-mint);
  font-size: 12px;
  font-weight: 500;
  white-space: nowrap;
}

.dl-date-src {
  color: var(--color-text-primary);
  font-weight: 500;
}

.dl-date-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 12px;
}

.dl-date-cadence {
  font-size: 12px;
  color: var(--color-text-muted);
  white-space: nowrap;
}

.dl-mono {
  font-family: 'IBM Plex Mono', 'Cascadia Code', monospace;
  font-size: 12px;
  color: var(--color-text-secondary);
}

.dl-accordions {
  border-top: 1px solid var(--color-bg-border);
}

.dl-acc {
  border-bottom: 1px solid var(--color-bg-border);
}

.dl-acc-sum {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 8px 16px;
  padding: 14px 4px;
  cursor: pointer;
  font-size: 1rem;
  font-weight: 600;
  color: var(--color-text-primary);
  list-style: none;
  transition: color 0.15s;
}

.dl-acc-sum::-webkit-details-marker {
  display: none;
}

.dl-acc-sum > span:first-child::before {
  content: '▸';
  display: inline-block;
  margin-right: 10px;
  color: var(--color-green-mint);
  transition: transform 0.15s;
}

.dl-acc[open] > .dl-acc-sum > span:first-child::before {
  transform: rotate(90deg);
}

.dl-acc-sum:hover {
  color: var(--color-green-mint);
}

.dl-acc-sum:focus-visible {
  outline: 2px solid var(--color-green-mint);
  outline-offset: 2px;
  border-radius: 4px;
}

.dl-acc-body {
  padding: 4px 4px 20px 20px;
}

.dl-acc-intro {
  font-size: 0.9375rem !important;
  color: var(--color-text-secondary) !important;
  margin-bottom: 0.875rem !important;
}

.dl-law-rows {
  border-top: 1px solid var(--color-bg-border);
}

.dl-acts {
  margin-bottom: 1rem;
}

.dl-law-row {
  display: grid;
  grid-template-columns: minmax(12rem, 17rem) minmax(0, 1fr);
  gap: 6px 18px;
  padding: 10px 0;
  border-bottom: 1px solid var(--color-bg-border);
  align-items: baseline;
}

.dl-art-row {
  display: grid;
  grid-template-columns: minmax(11rem, 14.5rem) minmax(0, 1fr) auto;
  gap: 6px 16px;
  padding: 10px 0;
  border-bottom: 1px solid var(--color-bg-border);
  align-items: baseline;
}

.dl-law-name {
  display: flex;
  flex-direction: column;
  gap: 2px;
  font-size: 0.875rem;
  font-weight: 600;
  color: var(--color-text-primary);
  line-height: 1.65;
  overflow-wrap: anywhere;
}

.dl-law-desc {
  font-size: 0.875rem;
  line-height: 1.75;
  color: var(--color-text-secondary);
  min-width: 0;
}

.dl-art-group {
  margin-top: 1.25rem;
}

.dl-art-head {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: baseline;
  gap: 6px 12px;
  margin-bottom: 6px;
}

.dl-art-head h5,
.dl-subhead,
.dl-jud-head h5 {
  font-size: 0.9375rem;
  font-weight: 600;
  color: var(--color-text-primary);
  margin: 0;
}

.dl-subhead {
  margin-top: 1.25rem;
  margin-bottom: 0.5rem;
}

.dl-rename {
  font-size: 0.8125rem;
  font-weight: 400;
  color: var(--color-text-muted);
}

.dl-art-rename {
  font-size: 0.75rem;
  font-weight: 400;
  color: var(--color-text-muted);
}

.dl-art-link {
  white-space: nowrap;
  font-size: 0.8125rem;
}

.dl-jud-groups {
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
}

.dl-jud-group {
  padding-top: 1rem;
  border-top: 1px solid var(--color-bg-border);
}

.dl-jud-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin-bottom: 6px;
}

.dl-jud-dot {
  width: 9px;
  height: 9px;
  border-radius: 50%;
  flex-shrink: 0;
}

.dl-jud-head .dl-mono {
  margin-left: auto;
}

.dl-jud-summary {
  font-size: 0.875rem !important;
  color: var(--color-text-secondary) !important;
  margin-bottom: 0.5rem !important;
}

.dl-jud-list {
  margin: 0.25rem 0 0.75rem !important;
}

.dl-jud-list li {
  font-size: 0.875rem !important;
  margin-bottom: 0.35rem !important;
}

.dl-jud-note {
  font-size: 0.8125rem !important;
  color: var(--color-text-muted) !important;
  margin-bottom: 0 !important;
}

@media (max-width: 720px) {
  .dl-law-row,
  .dl-art-row {
    grid-template-columns: 1fr;
    gap: 4px;
  }

  .dl-acc-body {
    padding-left: 4px;
  }
}
</style>
