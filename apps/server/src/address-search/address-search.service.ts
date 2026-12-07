import { Injectable } from '@nestjs/common';
import { ApiHttpException } from '@/common/http-error';

@Injectable()
export class AddressSearchService {
  async search(keyword: string, page: number, size: number) {
    if (!keyword || keyword.length < 2) {
      throw new ApiHttpException(400, 'keyword_must_be_at_least_2_characters');
    }

    const apiUrl = 'https://www.juso.go.kr/addrlink/addrLinkApi.do';
    const apiKey =
      process.env.JUSO_API_KEY || '';

    const response = await fetch(
      `${apiUrl}?confmKey=${encodeURIComponent(apiKey)}&currentPage=${page}&countPerPage=${size}&keyword=${encodeURIComponent(keyword)}&resultType=json`
    );

    if (!response.ok) {
      throw new ApiHttpException(400, 'address_search_failed');
    }

    const data = (await response.json()) as {
      results?: {
        common?: {
          errorCode?: string;
          errorMessage?: string;
          totalCount?: string;
        };
        juso?: Array<Record<string, string>>;
      };
    };

    if (data.results?.common?.errorCode !== '0') {
      throw new ApiHttpException(
        400,
        data.results?.common?.errorMessage || 'address_search_failed'
      );
    }

    const results =
      data.results?.juso?.map((item) => ({
        zipNo: item.zipNo,
        roadAddr: item.roadAddr,
        jibunAddr: item.jibunAddr,
        engAddr: item.engAddr,
        jibunAddrEng: item.jibunAddrEng,
        roadAddrPart1: item.roadAddrPart1,
        roadAddrPart2: item.roadAddrPart2,
        jibunAddrPart1: item.jibunAddrPart1,
        jibunAddrPart2: item.jibunAddrPart2,
        admCd: item.admCd,
        rnMgtSn: item.rnMgtSn,
        udrtYn: item.udrtYn,
        buldMgtSn: item.buldMgtSn,
        detBdNmList: item.detBdNmList,
        bdNm: item.bdNm,
        bdKdcd: item.bdKdcd,
        siNm: item.siNm,
        sggNm: item.sggNm,
        emdNm: item.emdNm,
        liNm: item.liNm,
        rn: item.rn,
        buldMnnm: item.buldMnnm,
        buldSlno: item.buldSlno,
        mtYn: item.mtYn,
        lnbrMnnm: item.lnbrMnnm,
        lnbrSlno: item.lnbrSlno,
        emdNo: item.emdNo,
      })) || [];

    return {
      results,
      pagination: {
        page,
        size,
        totalCount: Number(data.results?.common?.totalCount || 0),
      },
    };
  }
}
