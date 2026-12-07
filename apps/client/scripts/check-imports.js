#!/usr/bin/env node

/**
 * @src 임포트를 최대 2세그먼트로 제한하는 스크립트
 *
 * 아키텍처 규칙:
 * - ✅ 허용: @src/shared (2세그먼트 - 레이어 레벨만)
 * - ❌ 차단: @src/shared/lib (3+세그먼트 - 깊은 결합)
 *
 * 규칙 목적:
 * 프로덕션 코드에서 FSD 레이어 간의 깊은 결합을 방지합니다.
 * 테스트는 특정 임포트가 필요한 소비자이므로 예외입니다.
 *
 * 사용법:
 * node scripts/check-imports.js [디렉토리]
 * 기본값: src/
 *
 * 예시:
 * ✅ import { something } from "@src/shared"           (2세그먼트 - 허용)
 * ❌ import { something } from "@src/shared/lib"       (3세그먼트 - 차단)
 * ❌ import { something } from "@src/shared/lib/test"  (4+세그먼트 - 차단)
 */

import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// 디렉토리가 제공되었는지 확인, 기본값은 'src'
const targetDir = process.argv[2] || "src";

// 3+세그먼트 @src 임포트를 찾기 위한 정규식
const deepImportRegex = /from\s+["']@src\/[^"']+(?:\/[^"']+){2,}["']/g;

function checkFile(filePath) {
  try {
    const content = fs.readFileSync(filePath, "utf8");
    const matches = content.match(deepImportRegex);

    if (matches) {
      console.error(`❌ ${filePath}:`);
      matches.forEach(match => {
        const importPath = match.match(/from\s+["']([^"']+)["']/)[1];
        const segments = importPath.split("/").length;
        console.error(
          `   깊은 임포트 발견: ${importPath} (${segments}세그먼트)`
        );
        console.error(
          `   예상: @src/${importPath.split("/")[1]}만 사용 (최대 2세그먼트)`
        );
      });
      console.error("");
      return false;
    }
    return true;
  } catch (error) {
    console.error(`${filePath} 파일 읽기 오류:`, error.message);
    return false;
  }
}

function checkDirectory(dir) {
  let allValid = true;

  try {
    const files = fs.readdirSync(dir);

    for (const file of files) {
      const filePath = path.join(dir, file);
      const stat = fs.statSync(filePath);

      if (stat.isDirectory()) {
        // node_modules 및 기타 일반 디렉토리 건너뛰기
        if (!["node_modules", ".git", "dist", "coverage"].includes(file)) {
          allValid = checkDirectory(filePath) && allValid;
        }
      } else if (/\.(ts|tsx|js|jsx)$/.test(file)) {
        allValid = checkFile(filePath) && allValid;
      }
    }
  } catch (error) {
    console.error(`${dir} 디렉토리 읽기 오류:`, error.message);
    return false;
  }

  return allValid;
}

function main() {
  console.log(`🔍 ${targetDir}/에서 @src 임포트 검사 중...`);
  console.log("");

  if (!fs.existsSync(targetDir)) {
    console.error(`❌ ${targetDir} 디렉토리가 존재하지 않습니다`);
    process.exit(1);
  }

  const isValid = checkDirectory(targetDir);

  if (isValid) {
    console.log("✅ 모든 @src 임포트가 2세그먼트 규칙을 따릅니다");
    process.exit(0);
  } else {
    console.error("❌ 2세그먼트를 초과하는 @src 임포트가 발견되었습니다");
    console.error("");
    console.error("레이어 레벨 임포트 사용으로 수정:");
    console.error('  ❌ "@src/shared/lib/test"에서 임포트');
    console.error('  ✅ "@src/shared"에서 임포트');
    process.exit(1);
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main();
}

export { checkFile, checkDirectory };
