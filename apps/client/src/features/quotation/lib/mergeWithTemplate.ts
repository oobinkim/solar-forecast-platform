import { PDFDocument } from "pdf-lib";

export interface PdfMetadata {
  readonly title: string;
  readonly author: string;
  readonly subject?: string;
  readonly keywords?: string[];
  readonly creator?: string;
  readonly producer?: string;
}

interface MergeWithTemplateParams {
  readonly basePdfBytes: ArrayBuffer;
  readonly templatePdfBytes: ArrayBuffer;
  readonly metadata: PdfMetadata;
}

/**
 * base PDF와 template PDF를 병합하고 메타데이터를 설정
 *
 * 병합 순서: base 페이지들 → template 페이지들
 * 템플릿 로드/병합 실패 시 예외를 throw하여 호출부에서 base로 degrade 가능
 */
export async function mergeWithTemplate({
  basePdfBytes,
  templatePdfBytes,
  metadata,
}: MergeWithTemplateParams): Promise<Uint8Array> {
  const baseDoc = await PDFDocument.load(basePdfBytes);
  const tplDoc = await PDFDocument.load(templatePdfBytes);
  const mergedDoc = await PDFDocument.create();

  const basePages = await mergedDoc.copyPages(
    baseDoc,
    baseDoc.getPageIndices()
  );
  basePages.forEach(p => mergedDoc.addPage(p));

  const tplPages = await mergedDoc.copyPages(tplDoc, tplDoc.getPageIndices());
  tplPages.forEach(p => mergedDoc.addPage(p));

  mergedDoc.setTitle(metadata.title);
  mergedDoc.setAuthor(metadata.author);
  if (metadata.subject) mergedDoc.setSubject(metadata.subject);
  if (metadata.keywords?.length) mergedDoc.setKeywords(metadata.keywords);
  if (metadata.creator) mergedDoc.setCreator(metadata.creator);
  if (metadata.producer) mergedDoc.setProducer(metadata.producer);
  mergedDoc.setCreationDate(new Date());

  return await mergedDoc.save();
}
