# アクセス集計

`weekly/<月曜の日付>.json` に、GoatCounter の1週間分（日本時間の月曜〜日曜）の合計が入ります。GitHub Actions が毎週月曜の朝に保存します。

| イベント | 意味 |
|---|---|
| `site-live-view` | サイトでライブ情報の表まで見た |
| `site-live-menu` | メニューの「Live」を押した |
| `site-next-live` | ページ上部の「次のライブ」を押した |
| `site-live-ticket` | ライブ欄の「詳細・チケット」などのリンクを押した |
| `site-game` | サイトからゲームを開いた |
| `site-x` / `site-instagram` | SNSのリンクを押した |
| `game-start` | ゲームの最初の画面をタップした |
| `game-play-<ステージ>` | ステージを始めた（やり直しも1回と数える） |
| `game-clear-<ステージ>` | ステージをクリアした（同じく毎回数える） |
| `game-live` | ゲームからライブ情報を開いた |
| `game-share-x` | スコアのXシェアを押した |
| `game-listen` | Listening Room を開いた |

「夜通しの祭り」は終わりのないステージなので、`game-clear` はありません。`game-play` と `game-clear` 以外は、同じ人が短い間に何度押しても1回と数えます。

自分のアクセスを数えないようにするには、使っているブラウザで https://aotphud.github.io/#toggle-goatcounter を1回開きます（もう一度開くと元に戻ります）。
