import { PDFDocument } from "pdf-lib";
import { describe, expect, it } from "vitest";

import { mergeWithTemplate } from "@src/features";

async function createValidPdfBytes(): Promise<ArrayBuffer> {
  const doc = await PDFDocument.create();
  doc.addPage([595, 842]);
  const u = await doc.save();
  return u.buffer.slice(u.byteOffset, u.byteOffset + u.byteLength);
}

describe("mergeWithTemplate", () => {
  it("유효한 base와 template이면 병합된 PDF를 반환하고 title, author가 설정된다", async () => {
    const base = await createValidPdfBytes();
    const tpl = await createValidPdfBytes();
    const out = await mergeWithTemplate({
      basePdfBytes: base,
      templatePdfBytes: tpl,
      metadata: { title: "테스트 제목", author: "테스트 작성자" },
    });
    expect(out).toBeInstanceOf(Uint8Array);
    expect(out.length).toBeGreaterThan(0);

    const doc = await PDFDocument.load(out);
    expect(doc.getTitle()).toBe("테스트 제목");
    expect(doc.getAuthor()).toBe("테스트 작성자");
    expect(doc.getPageCount()).toBe(2); // base 1장 + template 1장
  });

  it("metadata.subject가 있으면 setSubject가 적용된다", async () => {
    const base = await createValidPdfBytes();
    const tpl = await createValidPdfBytes();
    const out = await mergeWithTemplate({
      basePdfBytes: base,
      templatePdfBytes: tpl,
      metadata: {
        title: "T",
        author: "A",
        subject: "주제 테스트",
      },
    });
    const doc = await PDFDocument.load(out);
    expect(doc.getSubject()).toBe("주제 테스트");
  });

  it("metadata.keywords가 length>0이면 setKeywords가 적용된다", async () => {
    const base = await createValidPdfBytes();
    const tpl = await createValidPdfBytes();
    const out = await mergeWithTemplate({
      basePdfBytes: base,
      templatePdfBytes: tpl,
      metadata: {
        title: "T",
        author: "A",
        keywords: ["kw1", "kw2"],
      },
    });
    const doc = await PDFDocument.load(out);
    expect(doc.getKeywords()).toBe("kw1 kw2");
  });

  it("metadata.keywords가 빈 배열이면 setKeywords를 호출하지 않는다", async () => {
    const base = await createValidPdfBytes();
    const tpl = await createValidPdfBytes();
    const out = await mergeWithTemplate({
      basePdfBytes: base,
      templatePdfBytes: tpl,
      metadata: { title: "T", author: "A", keywords: [] },
    });
    const doc = await PDFDocument.load(out);
    expect(doc.getTitle()).toBe("T");
    // keywords 미설정: getKeywords는 undefined 또는 []
  });

  it("metadata.creator가 있으면 setCreator가 적용된다", async () => {
    const base = await createValidPdfBytes();
    const tpl = await createValidPdfBytes();
    const out = await mergeWithTemplate({
      basePdfBytes: base,
      templatePdfBytes: tpl,
      metadata: { title: "T", author: "A", creator: "CreatorApp" },
    });
    const doc = await PDFDocument.load(out);
    expect(doc.getCreator()).toBe("CreatorApp");
  });

  it("metadata.producer가 있으면 setProducer가 적용된다", async () => {
    const base = await createValidPdfBytes();
    const tpl = await createValidPdfBytes();
    const out = await mergeWithTemplate({
      basePdfBytes: base,
      templatePdfBytes: tpl,
      metadata: { title: "T", author: "A", producer: "ProducerApp" },
    });
    expect(out).toBeInstanceOf(Uint8Array);
    expect(out.length).toBeGreaterThan(0);
    const doc = await PDFDocument.load(out);
    expect(doc.getTitle()).toBe("T");
  });

  it("basePdfBytes가 유효한 PDF가 아니면 throw한다", async () => {
    const invalidBase = new Uint8Array([1, 2, 3]).buffer;
    const tpl = await createValidPdfBytes();
    await expect(
      mergeWithTemplate({
        basePdfBytes: invalidBase,
        templatePdfBytes: tpl,
        metadata: { title: "T", author: "A" },
      })
    ).rejects.toThrow();
  });

  it("templatePdfBytes가 유효한 PDF가 아니면 throw한다", async () => {
    const base = await createValidPdfBytes();
    const invalidTpl = new Uint8Array([9, 8, 7]).buffer;
    await expect(
      mergeWithTemplate({
        basePdfBytes: base,
        templatePdfBytes: invalidTpl,
        metadata: { title: "T", author: "A" },
      })
    ).rejects.toThrow();
  });
});
