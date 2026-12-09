# まなびのとびら v2 — 校内公開前確認

根拠: 2026-12-08 校内決裁Excel（O列）、[マスター指示書 v2.5](https://docs.google.com/document/d/1qpyrQtGH5PhQ21pgJiOrgvJLbzM48JJi-ANyzyx93uk/edit?tab=t.0)、旧index.html。

- 全53カード = 現行24（準備中1含む）+ 新規承認29。新規未決裁2（算数アタック、まなびのめばえ）は不追加。見送り5件は不追加。
- 新規18件にはExcel記載のURL候補、11件はURL空欄。現在のHTTP到達・児童入口・無料機能・データ取扱いは未確認のため、新規カードは未有効。校内確認後に `catalog.js` の `candidateUrl` を `url` に移し `releaseStatus` を `live` に変更（授業限定は `lesson`）。危険・個人情報を扱う教材は条件を確認後にのみ有効化。
- 既存23リンクのURLを元HTMLと照合。既存の条件付き承認Kahoot、Classroomは授業限定。外部7件は未決裁のため既存の掲載を維持、注意を表示。旧ランキング登録と閲覧リンクは下記台帳に保持し、短縮先、識別可能な成績公開、校内ルールが確認できるまで児童画面では非表示。リポジトリ・学習記録は変更しない。
- 双葉のアニメーション用script、picture、画像URL、バナー内容は元HTMLと一致。ナビのみ改修。CSS/JS・新規カードの文言は実装したが、個別アプリの画像・操作動画は権利と実素材が確認できるまで未制作（内容を示す短い文字プレビューを採用）。
- 学年・テーマ対応はExcelとREADMEから設定した目安であり、指導要領の配当確認済みとはしない。公式資料との照合は別途必要。
- ローカルストレージは `manabinotobira.catalog.v2` の学年・最後に開いたappIdのみ。共有端末で消去可。個人情報収集、分析、販売リンクなし。

## 新規29件の公開確認台帳

|アプリ|URL候補|公開前の条件|
|---|---|---|
|かぞえかた名人|https://kou-no1.github.io/kazoekata/|公開先・読み上げ確認|
|ことばの達人|https://kou-no1.github.io/kotoba-no-tatsujin/|小学生・無料入口を確認|
|もじのたね|https://kou-no1.github.io/moji-no-tane/|実名プロフィールを使わない|
|星間通信局|https://kou-no1.github.io/english-station/|児童入口・音声・ペア交信を確認|
|でんきのほし|https://kou-no1.github.io/denki-no-hoshi/|小学校コース・安全な実験の扱い確認|
|宇宙のものさし|https://kou-no1.github.io/uchu-scale/|縮尺・数値・画像を確認|
|月のかたちシミュレーター|https://manabitane.jp/tsukinokatachi/|README記載の公開URL。実機確認|
|けいさんフラッシュ|https://kou-no1.github.io/keisan-flash/|速度より正確さを選べる設定確認|
|カタチのほし|https://manabitane.jp/katachi-no-hoshi/|小学校ルートを確認|
|体育ナビ|https://kou-no1.github.io/taiiku-navi/|無料児童用・動画の確認|
|どくしょのたね|https://kou-no1.github.io/dokusho-no-tane/|学校モード・端末内記録を確認|
|漢検まなび帖|https://manabitane.jp/kanken/|5〜10級・GAS送信無効の学校利用を確認|
|じゅんびのたね|https://kou-no1.github.io/junbi-no-tane/|保存・共有端末を確認|
|つくもがみ探検隊|https://manabitane.jp/tsukumogami-tankentai/|README記載の公開候補。正式版・演出確認|
|グラフのたね|https://kou-no1.github.io/graph-no-tane/|配信ビルド・入力情報を確認|
|リコーダークエスト|https://kou-no1.github.io/recorder-quest/|運指方式・収録曲・権利確認|
|デジたるなわとびカード|https://kou-no1.github.io/nawatobi-card/|家庭版と学校利用の区別・実名不要確認|
|ことばのたね|未確定|児童向け入口・公開URL確認|
|偉人エピソード図鑑|未確定|公開URL・内容・出典確認|
|かずのものさし|https://kou-no1.github.io/kazu-no-scale/|縮尺と素材の公開確認|
|かずのたね|未確定|就学前向け内容を小学校入門・支援で使用|
|フォームのたね|未確定|授業限定。カメラ・映り込み・保存・同意・校内ルール|
|ふしぎの実験室|未確定|公開設定・実験安全・未実装項目確認|
|防災ミッション|未確定|試験公開版。専門レビュー・実機・地域リンク確認|
|からだ大探検|未確定|正式公開URL・人体図と説明を確認|
|元素のほし|未確定|正式公開URL・小学生向け発展・安全説明確認|
|恐竜タイムトラベラー|未確定|正式公開URL・教材・画像を確認|
|いのちの地図|未確定|正式公開URL・画像・保全情報を確認|
|みらいのたね|未確定|開発プレビュー。職業教材・正式公開URL確認|

## 旧ランキング・登録リンク（現行HTMLより、確認待ち）

- https://docs.google.com/forms/d/e/1FAIpQLSfG8HFSlOMNhnkMOT9zB1U_UiL2AoWYPCQS7Ijd-kRtzifPOQ/viewform
- https://manabitane.jp/todofuken/todofuken_ranking.html
- https://x.gd/6XZwz
- https://x.gd/tWriy
- https://x.gd/YgQ37
- https://x.gd/lzweW
- https://x.gd/czFSI
- https://x.gd/nSAZO
- https://x.gd/kIHqJ
- https://x.gd/I37np
- https://x.gd/nC9O1

## 受入テスト

- [x] カタログ件数・ID重複・承認件数・既存リンク一致の静的チェック（生成時）
- [x] 元双葉バナー・外部スクリプトの保存を静的チェック
- [ ] 全URLの到達性、リダイレクト、ChromeOS・iPadでの表示と児童入口
- [ ] 学年→教科→テーマ→学習開始、学年変更、検索、NEW全表示、再訪、保存拒否、キーボード、320/375/390/768/1024/1440px、文字拡大、色覚・動き軽減、双葉動画の実機確認
- [ ] 学年対応の一次資料照合、児童向け実利用テスト、ランキング・外部サービス・カメラ・試験版の校内確認
- [ ] 本番反映承認、公開後のリンク再確認

## 実施済み内部テスト（2026-12-09）

実ファイルを再取得し、JavaScript構文・簡易DOMによる動作試験23項目を実行して全件成功。元の双葉バナーのHTML一致、外部スクリプト一致、53件、29承認追加、18 URL候補、見送りと未決裁追加の排除、既存23リンク一致、初期全件、NEW 3件→29件、学年・教科・テーマ・目的・検索の絞り込み、絞り込み後の一覧優先、学年保存・全件リセット、前回開いたアプリ・履歴消去を検証。実ブラウザー、通信、実端末、実児童によるテストとは区別する。

mainは変更しない。
