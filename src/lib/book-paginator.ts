"use client";

import { getCategoryLabel } from "@/lib/constants";
import { formatArabicDate, toArabicDigits } from "@/lib/format";
import { escapeHtml } from "@/lib/security";
import type { Publication } from "@/lib/types";

export interface BookPageItem {
  pageNumber: number;
  html: string;
  isTitlePage?: boolean;
}

interface PaginationOptions {
  article: Publication;
  safeContentHtml: string;
  pageContentWidth: number;
  pageContentHeight: number;
  fontSizePx: number;
}

const HEADING_TAGS = new Set(["H1", "H2", "H3", "H4", "H5", "H6"]);
const CONTAINER_UNWRAP_TAGS = new Set(["SECTION", "ARTICLE", "HEADER", "FOOTER"]);

function buildTitleFolioHtml(article: Publication): string {
  const parts: string[] = [];
  const categoryLabel = escapeHtml(getCategoryLabel(article.category));
  const title = escapeHtml(article.title);
  const author = article.authorName?.trim()
    ? escapeHtml(article.authorName.trim())
    : "";
  const formattedDate = article.publishedAt?.trim()
    ? escapeHtml(formatArabicDate(article.publishedAt.trim()))
    : "";
  const reading = escapeHtml(
    `${toArabicDigits(article.readingMinutes)} د قراءة`
  );

  parts.push(
    `<div class="mb-3 pb-3 border-b-2 border-[#B89554]/70">` +
      `<div class="flex flex-wrap items-center justify-between gap-2 mb-2">` +
      `<span class="inline-block px-2.5 py-0.5 rounded-full bg-[#76232C] text-[#FAF6EF] text-[10px] font-bold font-sans">${categoryLabel}</span>` +
      `<span class="text-[11px] text-[#77716A] font-sans">${reading}${formattedDate ? ` • ${formattedDate}` : ""}</span>` +
      `</div>` +
      `<h1 style="font-size:1.38em;line-height:1.42;color:#76232C;font-weight:800;margin:0 0 6px 0;">${title}</h1>` +
      (author
        ? `<p class="font-sans" style="font-size:0.78em;color:#244C3B;font-weight:700;margin:0;">بقلم: ${author}</p>`
        : "") +
      `</div>`
  );

  if (article.excerpt?.trim()) {
    parts.push(
      `<blockquote style="margin-top:0.4rem;margin-bottom:0.85rem;">${escapeHtml(
        article.excerpt.trim()
      )}</blockquote>`
    );
  }

  return parts.join("");
}

function collectSemanticHtmlBlocks(html: string): string[] {
  const parserDiv = document.createElement("div");
  parserDiv.innerHTML = html;
  parserDiv
    .querySelectorAll("script, style, iframe, object, embed, svg, form, link, meta")
    .forEach((node) => node.remove());
  parserDiv.querySelectorAll("*").forEach((node) => {
    for (const attr of Array.from(node.attributes)) {
      const name = attr.name.toLowerCase();
      const val = attr.value.trim().toLowerCase();
      if (
        name.startsWith("on") ||
        ((name === "href" || name === "src") &&
          (val.startsWith("javascript:") || val.startsWith("vbscript:") || val.startsWith("data:text")))
      ) {
        node.removeAttribute(attr.name);
      }
    }
  });

  const blocks: string[] = [];

  function pushElement(el: Element) {
    const tag = el.tagName.toUpperCase();

    if (
      CONTAINER_UNWRAP_TAGS.has(tag) ||
      (tag === "DIV" && !el.classList.contains("poetry-block"))
    ) {
      if (el.children.length > 0) {
        Array.from(el.children).forEach(pushElement);
        return;
      }
    }

    if (tag === "UL" || tag === "OL") {
      const listItems = Array.from(el.children).filter(
        (child) => child.tagName.toUpperCase() === "LI"
      );
      if (listItems.length > 0) {
        const startAttr = Number(el.getAttribute("start") || "1") || 1;
        listItems.forEach((li, idx) => {
          const singleList = document.createElement(tag.toLowerCase());
          for (const attr of Array.from(el.attributes)) {
            if (attr.name !== "start") {
              singleList.setAttribute(attr.name, attr.value);
            }
          }
          if (tag === "OL") {
            singleList.setAttribute("start", String(startAttr + idx));
          }
          singleList.appendChild(li.cloneNode(true));
          blocks.push(singleList.outerHTML);
        });
        return;
      }
    }

    if (tag === "DIV" && el.classList.contains("poetry-block")) {
      const lines = Array.from(el.children);
      if (lines.length > 4) {
        for (let i = 0; i < lines.length; i += 2) {
          const sliceDiv = document.createElement("div");
          sliceDiv.className = el.className;
          lines.slice(i, i + 2).forEach((ln) => sliceDiv.appendChild(ln.cloneNode(true)));
          blocks.push(sliceDiv.outerHTML);
        }
        return;
      }
    }

    const outer = el.outerHTML.trim();
    if (outer) {
      blocks.push(outer);
    }
  }

  Array.from(parserDiv.childNodes).forEach((node) => {
    if (node.nodeType === Node.ELEMENT_NODE) {
      pushElement(node as Element);
    } else if (node.nodeType === Node.TEXT_NODE) {
      const txt = node.textContent?.trim();
      if (txt) {
        blocks.push(`<p>${escapeHtml(txt)}</p>`);
      }
    }
  });

  return blocks;
}

function getBlockTag(blockHtml: string): string {
  const m = /^<\s*([a-zA-Z0-9]+)/.exec(blockHtml.trim());
  return m ? m[1].toUpperCase() : "P";
}

function splitOversizedTextBlock(
  blockHtml: string,
  probe: HTMLElement,
  existingHtml: string,
  maxHeight: number
): { fitted: string | null; remainder: string | null } {
  const tmp = document.createElement("div");
  tmp.innerHTML = blockHtml;
  const el = tmp.firstElementChild;
  if (!el) return { fitted: null, remainder: blockHtml };

  const tag = el.tagName.toUpperCase();
  if (tag !== "P" && tag !== "BLOCKQUOTE") {
    return { fitted: null, remainder: blockHtml };
  }

  // Only perform word-level split if there are no child tags (or flatten purely plain text cleanly).
  if (el.children.length > 0) {
    return { fitted: null, remainder: blockHtml };
  }

  const fullText = (el.textContent || "").trim();
  const words = fullText.split(/\s+/).filter(Boolean);
  if (words.length <= 6) {
    return { fitted: null, remainder: blockHtml };
  }

  let low = 1;
  let high = words.length - 1;
  let best = 0;

  while (low <= high) {
    const mid = Math.floor((low + high) / 2);
    const candidate = `<${tag.toLowerCase()}>${escapeHtml(
      words.slice(0, mid).join(" ")
    )}</${tag.toLowerCase()}>`;
    probe.innerHTML = existingHtml + candidate;
    if (probe.scrollHeight <= maxHeight) {
      best = mid;
      low = mid + 1;
    } else {
      high = mid - 1;
    }
  }

  if (best < 4) {
    return { fitted: null, remainder: blockHtml };
  }

  const fitted = `<${tag.toLowerCase()}>${escapeHtml(
    words.slice(0, best).join(" ")
  )}</${tag.toLowerCase()}>`;
  const remainder = `<${tag.toLowerCase()}>${escapeHtml(
    words.slice(best).join(" ")
  )}</${tag.toLowerCase()}>`;

  return { fitted, remainder };
}

function mergeAdjacentLists(htmlParts: string[]): string {
  const wrapper = document.createElement("div");
  wrapper.innerHTML = htmlParts.join("\n");
  const outChildren: Element[] = [];

  for (const child of Array.from(wrapper.children)) {
    const tag = child.tagName.toUpperCase();
    const prev = outChildren[outChildren.length - 1];
    if (
      prev &&
      (tag === "OL" || tag === "UL") &&
      prev.tagName.toUpperCase() === tag
    ) {
      Array.from(child.children).forEach((li) => prev.appendChild(li.cloneNode(true)));
    } else {
      outChildren.push(child.cloneNode(true) as Element);
    }
  }

  return outChildren.map((el) => el.outerHTML).join("\n");
}

export function paginatePublicationForBook({
  article,
  safeContentHtml,
  pageContentWidth,
  pageContentHeight,
  fontSizePx,
}: PaginationOptions): BookPageItem[] {
  if (typeof document === "undefined") return [];

  const titleFolioHtml = buildTitleFolioHtml(article);
  const queue = collectSemanticHtmlBlocks(safeContentHtml);

  const host = document.createElement("div");
  host.style.cssText = [
    "position:fixed",
    "top:-99999px",
    "left:-99999px",
    "visibility:hidden",
    "pointer-events:none",
    `width:${Math.max(220, pageContentWidth)}px`,
    "z-index:-1",
  ].join(";");

  const probe = document.createElement("div");
  probe.className = "editorial-book-prose";
  probe.setAttribute("dir", "rtl");
  probe.style.setProperty("--book-font-size", `${fontSizePx}px`);
  probe.style.width = `${Math.max(220, pageContentWidth)}px`;

  host.appendChild(probe);
  document.body.appendChild(host);

  const safeLimit = Math.max(180, pageContentHeight - 16);
  const pages: BookPageItem[] = [];

  try {
    let currentParts: string[] = [titleFolioHtml];
    let isFirstPage = true;

    const flushPage = () => {
      if (currentParts.length === 0) return;
      pages.push({
        pageNumber: pages.length + 1,
        html: mergeAdjacentLists(currentParts),
        isTitlePage: isFirstPage,
      });
      isFirstPage = false;
      currentParts = [];
    };

    while (queue.length > 0) {
      const nextBlock = queue[0];
      const currentHtml = currentParts.join("\n");
      const candidateHtml = currentHtml ? `${currentHtml}\n${nextBlock}` : nextBlock;
      probe.innerHTML = candidateHtml;

      const fitsSingle = probe.scrollHeight <= safeLimit;

      if (fitsSingle) {
        // Keep-with-next protection for headings so they never strand alone at bottom
        const tag = getBlockTag(nextBlock);
        const pageHasRealContent = isFirstPage
          ? currentParts.length > 0
          : currentParts.length > 0;

        if (HEADING_TAGS.has(tag) && queue.length > 1 && pageHasRealContent) {
          const following = queue[1];
          probe.innerHTML = `${candidateHtml}\n${following}`;
          if (probe.scrollHeight > safeLimit) {
            // Check if following is an oversized block whose first words at least fit after heading
            const remSpace =
              safeLimit -
              (() => {
                probe.innerHTML = candidateHtml;
                return probe.scrollHeight;
              })();
            if (remSpace < fontSizePx * 3.6) {
              flushPage();
              continue;
            }
          }
        }

        currentParts.push(queue.shift()!);
        continue;
      }

      // Did not fit on current page. If current page already holds blocks (or title masthead on page 1),
      // push to a clean new page first unless we are already at page top.
      const onlyTitleFolioOnPage = isFirstPage && currentParts.length === 1;
      const hasBlocksOnPage =
        currentParts.length > 0 && !onlyTitleFolioOnPage;

      if (hasBlocksOnPage) {
        flushPage();
        continue;
      }

      if (onlyTitleFolioOnPage) {
        // Check if block fits better alone on page 2 OR try splitting first chunk onto page 1 cleanly
        const { fitted, remainder } = splitOversizedTextBlock(
          nextBlock,
          probe,
          `${currentHtml}\n`,
          safeLimit
        );
        if (fitted && remainder) {
          currentParts.push(fitted);
          queue[0] = remainder;
          flushPage();
          continue;
        }
        flushPage();
        continue;
      }

      // Page is completely empty and block STILL exceeds full page height: split cleanly at word boundaries.
      const { fitted, remainder } = splitOversizedTextBlock(
        nextBlock,
        probe,
        "",
        safeLimit
      );
      if (fitted && remainder) {
        currentParts.push(fitted);
        queue[0] = remainder;
        flushPage();
      } else {
        // Force placement to guarantee zero infinite loops or dropped blocks
        currentParts.push(queue.shift()!);
        flushPage();
      }
    }

    flushPage();
  } finally {
    document.body.removeChild(host);
  }

  if (pages.length === 0) {
    pages.push({
      pageNumber: 1,
      html: titleFolioHtml,
      isTitlePage: true,
    });
  }

  return pages;
}
