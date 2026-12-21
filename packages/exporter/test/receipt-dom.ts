import { load } from "cheerio";

// Static visibility only. Clipping, print rules and computed CSS need browser review.
export function receiptDom(html: string) {
  const $ = load(html);
  $("[hidden],script,style,template").remove();
  $("[style]").each((_, node) => {
    if (/(?:^|;)\s*(?:display\s*:\s*none|visibility\s*:\s*hidden|opacity\s*:\s*0)(?:\s*!important)?\s*(?:;|$)/i.test($(node).attr("style")!)) {
      $(node).remove();
    }
  });
  return $;
}
