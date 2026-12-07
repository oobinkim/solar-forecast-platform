#!/usr/bin/env node

// 빌드 결과 확인 스크립트
const fs = require("fs");
const path = require("path");

console.log("=== 빌드 결과 확인 ===\n");

// 1. 빌드된 파일 확인
const distPath = path.join(process.cwd(), "dist");
if (!fs.existsSync(distPath)) {
  console.error("❌ dist 디렉토리가 없습니다. 먼저 빌드해주세요.");
  process.exit(1);
}

// 2. JS 파일 찾기
const jsPath = path.join(distPath, "assets", "js");
const jsFiles = fs.readdirSync(jsPath).filter(f => f.endsWith(".js"));

if (jsFiles.length === 0) {
  console.error("❌ JS 파일을 찾을 수 없습니다.");
  process.exit(1);
}

console.log(`✅ ${jsFiles.length}개의 JS 파일을 찾았습니다.`);

// 3. API 키 확인
const mainJs = path.join(jsPath, jsFiles[0]);
const content = fs.readFileSync(mainJs, "utf8");

// 네이버 API 키 확인
const naverKeyMatch = content.match(/ncpKeyId=([^&]+)/);
if (naverKeyMatch) {
  const key = naverKeyMatch[1];
  if (key === "%VITE_NAVER_API%") {
    console.log("❌ 네이버 API 키가 치환되지 않았습니다.");
    console.log("현재 값:", key);
  } else {
    console.log("✅ 네이버 API 키가 정상적으로 치환되었습니다.");
    console.log("키 값:", key.substring(0, 10) + "...");
  }
} else {
  console.log("❌ 네이버 API 키를 찾을 수 없습니다.");
}

// 서브모듈 확인
const submoduleMatch = content.match(/submodules=([^&]+)/);
if (submoduleMatch) {
  const submodules = submoduleMatch[1];
  if (submodules === "%VITE_NAVER_SUBMODULES%") {
    console.log("❌ 서브모듈이 치환되지 않았습니다.");
  } else {
    console.log("✅ 서브모듈이 정상적으로 치환되었습니다.");
    console.log("서브모듈:", submodules);
  }
}

// 4. 파일 크기 확인
const stats = fs.statSync(mainJs);
console.log(`\n📦 파일 크기: ${(stats.size / 1024).toFixed(2)} KB`);

console.log("\n=== 확인 완료 ===");
