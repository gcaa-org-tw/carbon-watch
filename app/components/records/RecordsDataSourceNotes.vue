<template>
  <section id="records-data-source" class="dl-src">
    <h2>
      裁罰、工安與司法案件資料來源
    </h2>
    <p class="dl-src-lead">
      本網站收錄名單企業 2016 年起之現行公開紀錄；若原始機關已自公開資料集撤下某筆處分，本網站亦同步移除。各來源可取得之起始年份不同，另列於下方括號內。環境部與勞動部裁處資料每日自動更新，重大職災、職場重大災害檢查與司法院裁判書每週定期更新。詳細資料串接規則、關鍵名詞定義與完整篩選法條清單，請見<NuxtLink to="/records/guide/">紀錄資料使用說明書</NuxtLink>。
    </p>

    <div class="detail-card dl-src-body">
      <div class="dl-src-group">
        <h3>環境裁罰</h3>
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
      </div>

      <div class="dl-src-group">
        <h3>勞動裁罰</h3>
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
          收錄與大型製造業勞動條件直接相關之《勞動基準法》、《性別平等工作法》與《勞工職業災害保險及保護法》裁處（公布依據分別為各該法第 80 條之 1、第 38 條之 1 及第 100 條）。違反《職業安全衛生法》紀錄另列於「工安與職災」。
        </p>
      </div>

      <div class="dl-src-group">
        <h3>工安與職災</h3>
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
      </div>

      <div class="dl-src-group">
        <h3>司法案件</h3>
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
      </div>
    </div>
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
  margin-bottom: 1rem;
  line-height: 1.3;
  border-left: 4px solid var(--color-green-mint);
  padding-left: 1rem;
}

.dl-src-lead {
  font-size: 1rem;
  line-height: 1.75;
  color: var(--color-earth-brown);
  margin: 0 0 1.25rem;
}

.dl-src-body {
  padding: 20px 24px;
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.dl-src-group {
  padding-bottom: 20px;
  border-bottom: 1px solid var(--color-bg-border);
}

.dl-src-group:last-child {
  padding-bottom: 0;
  border-bottom: 0;
}

.dl-src-group h3 {
  font-size: 15.5px;
  font-weight: 600;
  color: var(--color-text-primary);
  margin-bottom: 8px;
}

.dl-src-group ul {
  margin: 0 0 8px 18px;
  padding: 0;
  list-style: disc;
  font-size: 14.5px;
  line-height: 1.8;
  color: var(--color-text-secondary);
}

.dl-src-group p {
  font-size: 14.5px;
  line-height: 1.85;
  color: var(--color-text-secondary);
  margin: 0;
}

@media (max-width: 640px) {
  .dl-src-body {
    padding: 16px;
  }
}
</style>
