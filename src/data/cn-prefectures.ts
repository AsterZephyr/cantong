/**
 * China prefecture-level administrative divisions: 4 municipalities, 293
 * prefecture-level cities, 30 autonomous prefectures, 7 prefectures and 3
 * leagues, plus the main cities of Taiwan, Hong Kong and Macau.
 *
 * Coordinates are city-centre values rounded to two decimals (about 1 km).
 * The astronomical engine tolerates roughly 0.05 degree, and one degree of
 * longitude only moves true solar time by 4 minutes, so this precision is
 * enough for a chart. Counties and towns are not listed: use the prefecture
 * they belong to, or pass --lat and --lon explicitly.
 */

/**
 * [province, short name, pinyin, latitude, longitude, suffix]
 * The official name is short name + suffix. An omitted suffix means "市".
 * An explicit empty suffix means the short name is already the official name.
 */
export type PrefectureRow = readonly [
  province: string,
  short: string,
  pinyin: string,
  lat: number,
  lon: number,
  suffix?: string,
];

export type PrefectureKind =
  | 'municipality'
  | 'city'
  | 'autonomous-prefecture'
  | 'region'
  | 'league'
  | 'special';

export interface ProvinceInfo {
  zh: string;
  en: string;
  /** Extra formal Chinese names, for example "广西壮族自治区". */
  formal: string[];
  /** Extra English spellings, already lower-case and punctuation free. */
  enAliases: string[];
}

export const CN_MUNICIPALITIES: readonly string[] = ['北京', '天津', '上海', '重庆'];
export const CN_SPECIAL_REGIONS: readonly string[] = ['台湾', '香港', '澳门'];

export const CN_PROVINCES: readonly ProvinceInfo[] = [
  { zh: '北京', en: 'Beijing', formal: [], enAliases: [] },
  { zh: '天津', en: 'Tianjin', formal: [], enAliases: [] },
  { zh: '上海', en: 'Shanghai', formal: [], enAliases: [] },
  { zh: '重庆', en: 'Chongqing', formal: [], enAliases: [] },
  { zh: '河北', en: 'Hebei', formal: [], enAliases: [] },
  { zh: '山西', en: 'Shanxi', formal: [], enAliases: [] },
  { zh: '内蒙古', en: 'Inner Mongolia', formal: ['内蒙古自治区', '内蒙'], enAliases: ['neimenggu'] },
  { zh: '辽宁', en: 'Liaoning', formal: [], enAliases: [] },
  { zh: '吉林', en: 'Jilin', formal: [], enAliases: [] },
  { zh: '黑龙江', en: 'Heilongjiang', formal: [], enAliases: [] },
  { zh: '江苏', en: 'Jiangsu', formal: [], enAliases: [] },
  { zh: '浙江', en: 'Zhejiang', formal: [], enAliases: [] },
  { zh: '安徽', en: 'Anhui', formal: [], enAliases: [] },
  { zh: '福建', en: 'Fujian', formal: [], enAliases: [] },
  { zh: '江西', en: 'Jiangxi', formal: [], enAliases: [] },
  { zh: '山东', en: 'Shandong', formal: [], enAliases: [] },
  { zh: '河南', en: 'Henan', formal: [], enAliases: [] },
  { zh: '湖北', en: 'Hubei', formal: [], enAliases: [] },
  { zh: '湖南', en: 'Hunan', formal: [], enAliases: [] },
  { zh: '广东', en: 'Guangdong', formal: [], enAliases: [] },
  { zh: '广西', en: 'Guangxi', formal: ['广西壮族自治区'], enAliases: [] },
  { zh: '海南', en: 'Hainan', formal: [], enAliases: [] },
  { zh: '四川', en: 'Sichuan', formal: [], enAliases: [] },
  { zh: '贵州', en: 'Guizhou', formal: [], enAliases: [] },
  { zh: '云南', en: 'Yunnan', formal: [], enAliases: [] },
  { zh: '西藏', en: 'Tibet', formal: ['西藏自治区'], enAliases: ['xizang'] },
  { zh: '陕西', en: 'Shaanxi', formal: [], enAliases: [] },
  { zh: '甘肃', en: 'Gansu', formal: [], enAliases: [] },
  { zh: '青海', en: 'Qinghai', formal: [], enAliases: [] },
  { zh: '宁夏', en: 'Ningxia', formal: ['宁夏回族自治区'], enAliases: [] },
  { zh: '新疆', en: 'Xinjiang', formal: ['新疆维吾尔自治区'], enAliases: [] },
  { zh: '台湾', en: 'Taiwan', formal: [], enAliases: [] },
  { zh: '香港', en: 'Hong Kong', formal: ['香港特别行政区'], enAliases: ['hongkong'] },
  { zh: '澳门', en: 'Macau', formal: ['澳门特别行政区'], enAliases: ['macao'] },
];

export const CN_PREFECTURES: readonly PrefectureRow[] = [
  // Municipalities
  ['北京', '北京', 'Beijing', 39.9, 116.41],
  ['天津', '天津', 'Tianjin', 39.34, 117.36],
  ['上海', '上海', 'Shanghai', 31.23, 121.47],
  ['重庆', '重庆', 'Chongqing', 29.56, 106.55],

  // 河北
  ['河北', '石家庄', 'Shijiazhuang', 38.04, 114.51],
  ['河北', '唐山', 'Tangshan', 39.63, 118.18],
  ['河北', '秦皇岛', 'Qinhuangdao', 39.94, 119.6],
  ['河北', '邯郸', 'Handan', 36.61, 114.54],
  ['河北', '邢台', 'Xingtai', 37.07, 114.5],
  ['河北', '保定', 'Baoding', 38.87, 115.46],
  ['河北', '张家口', 'Zhangjiakou', 40.77, 114.89],
  ['河北', '承德', 'Chengde', 40.97, 117.96],
  ['河北', '沧州', 'Cangzhou', 38.3, 116.84],
  ['河北', '廊坊', 'Langfang', 39.52, 116.68],
  ['河北', '衡水', 'Hengshui', 37.74, 115.67],

  // 山西
  ['山西', '太原', 'Taiyuan', 37.87, 112.55],
  ['山西', '大同', 'Datong', 40.08, 113.3],
  ['山西', '阳泉', 'Yangquan', 37.86, 113.58],
  ['山西', '长治', 'Changzhi', 36.2, 113.12],
  ['山西', '晋城', 'Jincheng', 35.49, 112.85],
  ['山西', '朔州', 'Shuozhou', 39.33, 112.43],
  ['山西', '晋中', 'Jinzhong', 37.69, 112.75],
  ['山西', '运城', 'Yuncheng', 35.03, 111.01],
  ['山西', '忻州', 'Xinzhou', 38.42, 112.73],
  ['山西', '临汾', 'Linfen', 36.09, 111.52],
  ['山西', '吕梁', 'Lyuliang', 37.52, 111.14],

  // 内蒙古
  ['内蒙古', '呼和浩特', 'Hohhot', 40.84, 111.75],
  ['内蒙古', '包头', 'Baotou', 40.66, 109.84],
  ['内蒙古', '乌海', 'Wuhai', 39.65, 106.8],
  ['内蒙古', '赤峰', 'Chifeng', 42.26, 118.89],
  ['内蒙古', '通辽', 'Tongliao', 43.62, 122.24],
  ['内蒙古', '鄂尔多斯', 'Ordos', 39.61, 109.78],
  ['内蒙古', '呼伦贝尔', 'Hulunbuir', 49.21, 119.77],
  ['内蒙古', '巴彦淖尔', 'Bayannur', 40.76, 107.39],
  ['内蒙古', '乌兰察布', 'Ulanqab', 40.99, 113.13],
  ['内蒙古', '兴安', "Xing'an League", 46.08, 122.07, '盟'],
  ['内蒙古', '锡林郭勒', 'Xilingol', 43.93, 116.09, '盟'],
  ['内蒙古', '阿拉善', 'Alxa', 38.85, 105.73, '盟'],

  // 辽宁
  ['辽宁', '沈阳', 'Shenyang', 41.81, 123.43],
  ['辽宁', '大连', 'Dalian', 38.91, 121.61],
  ['辽宁', '鞍山', 'Anshan', 41.11, 122.99],
  ['辽宁', '抚顺', 'Fushun', 41.88, 123.96],
  ['辽宁', '本溪', 'Benxi', 41.29, 123.77],
  ['辽宁', '丹东', 'Dandong', 40.12, 124.35],
  ['辽宁', '锦州', 'Jinzhou', 41.1, 121.13],
  ['辽宁', '营口', 'Yingkou', 40.67, 122.24],
  ['辽宁', '阜新', 'Fuxin', 42.02, 121.67],
  ['辽宁', '辽阳', 'Liaoyang', 41.27, 123.24],
  ['辽宁', '盘锦', 'Panjin', 41.12, 122.07],
  ['辽宁', '铁岭', 'Tieling', 42.22, 123.73],
  ['辽宁', '朝阳', 'Chaoyang', 41.57, 120.45],
  ['辽宁', '葫芦岛', 'Huludao', 40.71, 120.84],

  // 吉林
  ['吉林', '长春', 'Changchun', 43.82, 125.32],
  ['吉林', '吉林', 'Jilin', 43.84, 126.55],
  ['吉林', '四平', 'Siping', 43.17, 124.35],
  ['吉林', '辽源', 'Liaoyuan', 42.89, 125.14],
  ['吉林', '通化', 'Tonghua', 41.73, 125.94],
  ['吉林', '白山', 'Baishan', 41.94, 126.42],
  ['吉林', '松原', 'Songyuan', 45.14, 124.83],
  ['吉林', '白城', 'Baicheng', 45.62, 122.84],
  ['吉林', '延边', 'Yanbian', 42.89, 129.51, '朝鲜族自治州'],

  // 黑龙江
  ['黑龙江', '哈尔滨', 'Harbin', 45.8, 126.53],
  ['黑龙江', '齐齐哈尔', 'Qiqihar', 47.35, 123.92],
  ['黑龙江', '鸡西', 'Jixi', 45.3, 130.97],
  ['黑龙江', '鹤岗', 'Hegang', 47.35, 130.3],
  ['黑龙江', '双鸭山', 'Shuangyashan', 46.64, 131.16],
  ['黑龙江', '大庆', 'Daqing', 46.59, 125.1],
  ['黑龙江', '伊春', 'Yichun', 47.73, 128.84],
  ['黑龙江', '佳木斯', 'Jiamusi', 46.8, 130.32],
  ['黑龙江', '七台河', 'Qitaihe', 45.77, 131.0],
  ['黑龙江', '牡丹江', 'Mudanjiang', 44.55, 129.63],
  ['黑龙江', '黑河', 'Heihe', 50.25, 127.53],
  ['黑龙江', '绥化', 'Suihua', 46.64, 126.97],
  ['黑龙江', '大兴安岭', 'Daxinganling', 50.42, 124.12, '地区'],

  // 江苏
  ['江苏', '南京', 'Nanjing', 32.06, 118.8],
  ['江苏', '无锡', 'Wuxi', 31.49, 120.31],
  ['江苏', '徐州', 'Xuzhou', 34.21, 117.28],
  ['江苏', '常州', 'Changzhou', 31.81, 119.97],
  ['江苏', '苏州', 'Suzhou', 31.3, 120.59],
  ['江苏', '南通', 'Nantong', 32.01, 120.89],
  ['江苏', '连云港', 'Lianyungang', 34.6, 119.22],
  ['江苏', '淮安', "Huai'an", 33.61, 119.02],
  ['江苏', '盐城', 'Yancheng', 33.35, 120.16],
  ['江苏', '扬州', 'Yangzhou', 32.39, 119.41],
  ['江苏', '镇江', 'Zhenjiang', 32.19, 119.45],
  ['江苏', '泰州', 'Taizhou', 32.46, 119.92],
  ['江苏', '宿迁', 'Suqian', 33.96, 118.28],

  // 浙江
  ['浙江', '杭州', 'Hangzhou', 30.27, 120.16],
  ['浙江', '宁波', 'Ningbo', 29.87, 121.55],
  ['浙江', '温州', 'Wenzhou', 28.0, 120.7],
  ['浙江', '嘉兴', 'Jiaxing', 30.75, 120.76],
  ['浙江', '湖州', 'Huzhou', 30.89, 120.09],
  ['浙江', '绍兴', 'Shaoxing', 30.0, 120.58],
  ['浙江', '金华', 'Jinhua', 29.08, 119.65],
  ['浙江', '衢州', 'Quzhou', 28.97, 118.87],
  ['浙江', '舟山', 'Zhoushan', 30.0, 122.21],
  ['浙江', '台州', 'Taizhou', 28.66, 121.42],
  ['浙江', '丽水', 'Lishui', 28.45, 119.92],

  // 安徽
  ['安徽', '合肥', 'Hefei', 31.82, 117.23],
  ['安徽', '芜湖', 'Wuhu', 31.33, 118.38],
  ['安徽', '蚌埠', 'Bengbu', 32.92, 117.39],
  ['安徽', '淮南', 'Huainan', 32.63, 117.0],
  ['安徽', '马鞍山', 'Maanshan', 31.67, 118.51],
  ['安徽', '淮北', 'Huaibei', 33.96, 116.8],
  ['安徽', '铜陵', 'Tongling', 30.93, 117.81],
  ['安徽', '安庆', 'Anqing', 30.54, 117.06],
  ['安徽', '黄山', 'Huangshan', 29.71, 118.34],
  ['安徽', '滁州', 'Chuzhou', 32.3, 118.32],
  ['安徽', '阜阳', 'Fuyang', 32.89, 115.81],
  ['安徽', '宿州', 'Suzhou', 33.65, 116.96],
  ['安徽', '六安', "Lu'an", 31.73, 116.52],
  ['安徽', '亳州', 'Bozhou', 33.84, 115.78],
  ['安徽', '池州', 'Chizhou', 30.66, 117.49],
  ['安徽', '宣城', 'Xuancheng', 30.94, 118.76],

  // 福建
  ['福建', '福州', 'Fuzhou', 26.07, 119.3],
  ['福建', '厦门', 'Xiamen', 24.48, 118.09],
  ['福建', '莆田', 'Putian', 25.45, 119.01],
  ['福建', '三明', 'Sanming', 26.26, 117.64],
  ['福建', '泉州', 'Quanzhou', 24.87, 118.68],
  ['福建', '漳州', 'Zhangzhou', 24.51, 117.65],
  ['福建', '南平', 'Nanping', 26.64, 118.18],
  ['福建', '龙岩', 'Longyan', 25.08, 117.02],
  ['福建', '宁德', 'Ningde', 26.67, 119.55],

  // 江西
  ['江西', '南昌', 'Nanchang', 28.68, 115.86],
  ['江西', '景德镇', 'Jingdezhen', 29.27, 117.18],
  ['江西', '萍乡', 'Pingxiang', 27.62, 113.85],
  ['江西', '九江', 'Jiujiang', 29.71, 116.0],
  ['江西', '新余', 'Xinyu', 27.82, 114.92],
  ['江西', '鹰潭', 'Yingtan', 28.26, 117.07],
  ['江西', '赣州', 'Ganzhou', 25.83, 114.93],
  ['江西', '吉安', "Ji'an", 27.11, 114.99],
  ['江西', '宜春', 'Yichun', 27.81, 114.42],
  ['江西', '抚州', 'Fuzhou', 27.95, 116.36],
  ['江西', '上饶', 'Shangrao', 28.45, 117.94],

  // 山东
  ['山东', '济南', 'Jinan', 36.65, 117.12],
  ['山东', '青岛', 'Qingdao', 36.07, 120.38],
  ['山东', '淄博', 'Zibo', 36.81, 118.05],
  ['山东', '枣庄', 'Zaozhuang', 34.81, 117.32],
  ['山东', '东营', 'Dongying', 37.43, 118.67],
  ['山东', '烟台', 'Yantai', 37.46, 121.45],
  ['山东', '潍坊', 'Weifang', 36.71, 119.16],
  ['山东', '济宁', 'Jining', 35.41, 116.59],
  ['山东', '泰安', "Tai'an", 36.2, 117.09],
  ['山东', '威海', 'Weihai', 37.51, 122.12],
  ['山东', '日照', 'Rizhao', 35.42, 119.53],
  ['山东', '临沂', 'Linyi', 35.1, 118.36],
  ['山东', '德州', 'Dezhou', 37.44, 116.36],
  ['山东', '聊城', 'Liaocheng', 36.46, 115.99],
  ['山东', '滨州', 'Binzhou', 37.38, 118.02],
  ['山东', '菏泽', 'Heze', 35.23, 115.48],

  // 河南
  ['河南', '郑州', 'Zhengzhou', 34.75, 113.63],
  ['河南', '开封', 'Kaifeng', 34.8, 114.31],
  ['河南', '洛阳', 'Luoyang', 34.62, 112.45],
  ['河南', '平顶山', 'Pingdingshan', 33.77, 113.19],
  ['河南', '安阳', 'Anyang', 36.1, 114.39],
  ['河南', '鹤壁', 'Hebi', 35.75, 114.3],
  ['河南', '新乡', 'Xinxiang', 35.3, 113.93],
  ['河南', '焦作', 'Jiaozuo', 35.22, 113.24],
  ['河南', '濮阳', 'Puyang', 35.76, 115.03],
  ['河南', '许昌', 'Xuchang', 34.04, 113.85],
  ['河南', '漯河', 'Luohe', 33.58, 114.02],
  ['河南', '三门峡', 'Sanmenxia', 34.77, 111.2],
  ['河南', '南阳', 'Nanyang', 32.99, 112.53],
  ['河南', '商丘', 'Shangqiu', 34.41, 115.66],
  ['河南', '信阳', 'Xinyang', 32.15, 114.09],
  ['河南', '周口', 'Zhoukou', 33.63, 114.65],
  ['河南', '驻马店', 'Zhumadian', 32.98, 114.02],

  // 湖北
  ['湖北', '武汉', 'Wuhan', 30.59, 114.31],
  ['湖北', '黄石', 'Huangshi', 30.2, 115.04],
  ['湖北', '十堰', 'Shiyan', 32.65, 110.8],
  ['湖北', '宜昌', 'Yichang', 30.69, 111.29],
  ['湖北', '襄阳', 'Xiangyang', 32.01, 112.14],
  ['湖北', '鄂州', 'Ezhou', 30.39, 114.89],
  ['湖北', '荆门', 'Jingmen', 31.04, 112.2],
  ['湖北', '孝感', 'Xiaogan', 30.93, 113.92],
  ['湖北', '荆州', 'Jingzhou', 30.33, 112.24],
  ['湖北', '黄冈', 'Huanggang', 30.45, 114.87],
  ['湖北', '咸宁', 'Xianning', 29.84, 114.32],
  ['湖北', '随州', 'Suizhou', 31.69, 113.38],
  ['湖北', '恩施', 'Enshi', 30.27, 109.49, '土家族苗族自治州'],

  // 湖南
  ['湖南', '长沙', 'Changsha', 28.23, 112.94],
  ['湖南', '株洲', 'Zhuzhou', 27.83, 113.13],
  ['湖南', '湘潭', 'Xiangtan', 27.83, 112.94],
  ['湖南', '衡阳', 'Hengyang', 26.89, 112.57],
  ['湖南', '邵阳', 'Shaoyang', 27.24, 111.47],
  ['湖南', '岳阳', 'Yueyang', 29.36, 113.13],
  ['湖南', '常德', 'Changde', 29.03, 111.7],
  ['湖南', '张家界', 'Zhangjiajie', 29.12, 110.48],
  ['湖南', '益阳', 'Yiyang', 28.55, 112.36],
  ['湖南', '郴州', 'Chenzhou', 25.77, 113.01],
  ['湖南', '永州', 'Yongzhou', 26.42, 111.61],
  ['湖南', '怀化', 'Huaihua', 27.55, 110.0],
  ['湖南', '娄底', 'Loudi', 27.7, 112.0],
  ['湖南', '湘西', 'Xiangxi', 28.31, 109.74, '土家族苗族自治州'],

  // 广东
  ['广东', '广州', 'Guangzhou', 23.13, 113.26],
  ['广东', '韶关', 'Shaoguan', 24.81, 113.6],
  ['广东', '深圳', 'Shenzhen', 22.54, 114.06],
  ['广东', '珠海', 'Zhuhai', 22.27, 113.58],
  ['广东', '汕头', 'Shantou', 23.35, 116.68],
  ['广东', '佛山', 'Foshan', 23.02, 113.12],
  ['广东', '江门', 'Jiangmen', 22.58, 113.08],
  ['广东', '湛江', 'Zhanjiang', 21.27, 110.36],
  ['广东', '茂名', 'Maoming', 21.66, 110.93],
  ['广东', '肇庆', 'Zhaoqing', 23.05, 112.47],
  ['广东', '惠州', 'Huizhou', 23.11, 114.42],
  ['广东', '梅州', 'Meizhou', 24.29, 116.12],
  ['广东', '汕尾', 'Shanwei', 22.79, 115.37],
  ['广东', '河源', 'Heyuan', 23.74, 114.7],
  ['广东', '阳江', 'Yangjiang', 21.86, 111.98],
  ['广东', '清远', 'Qingyuan', 23.68, 113.06],
  ['广东', '东莞', 'Dongguan', 23.02, 113.75],
  ['广东', '中山', 'Zhongshan', 22.52, 113.39],
  ['广东', '潮州', 'Chaozhou', 23.66, 116.62],
  ['广东', '揭阳', 'Jieyang', 23.55, 116.37],
  ['广东', '云浮', 'Yunfu', 22.92, 112.04],

  // 广西
  ['广西', '南宁', 'Nanning', 22.82, 108.37],
  ['广西', '柳州', 'Liuzhou', 24.33, 109.43],
  ['广西', '桂林', 'Guilin', 25.27, 110.29],
  ['广西', '梧州', 'Wuzhou', 23.48, 111.28],
  ['广西', '北海', 'Beihai', 21.48, 109.12],
  ['广西', '防城港', 'Fangchenggang', 21.69, 108.35],
  ['广西', '钦州', 'Qinzhou', 21.98, 108.65],
  ['广西', '贵港', 'Guigang', 23.11, 109.6],
  ['广西', '玉林', 'Yulin', 22.65, 110.18],
  ['广西', '百色', 'Baise', 23.9, 106.62],
  ['广西', '贺州', 'Hezhou', 24.4, 111.57],
  ['广西', '河池', 'Hechi', 24.69, 108.09],
  ['广西', '来宾', 'Laibin', 23.75, 109.22],
  ['广西', '崇左', 'Chongzuo', 22.38, 107.36],

  // 海南
  ['海南', '海口', 'Haikou', 20.04, 110.2],
  ['海南', '三亚', 'Sanya', 18.25, 109.51],
  ['海南', '三沙', 'Sansha', 16.83, 112.34],
  ['海南', '儋州', 'Danzhou', 19.52, 109.58],

  // 四川
  ['四川', '成都', 'Chengdu', 30.57, 104.07],
  ['四川', '自贡', 'Zigong', 29.34, 104.78],
  ['四川', '攀枝花', 'Panzhihua', 26.58, 101.72],
  ['四川', '泸州', 'Luzhou', 28.87, 105.44],
  ['四川', '德阳', 'Deyang', 31.13, 104.4],
  ['四川', '绵阳', 'Mianyang', 31.47, 104.68],
  ['四川', '广元', 'Guangyuan', 32.44, 105.84],
  ['四川', '遂宁', 'Suining', 30.53, 105.59],
  ['四川', '内江', 'Neijiang', 29.58, 105.06],
  ['四川', '乐山', 'Leshan', 29.55, 103.77],
  ['四川', '南充', 'Nanchong', 30.84, 106.11],
  ['四川', '眉山', 'Meishan', 30.08, 103.85],
  ['四川', '宜宾', 'Yibin', 28.77, 104.64],
  ['四川', '广安', "Guang'an", 30.46, 106.63],
  ['四川', '达州', 'Dazhou', 31.21, 107.47],
  ['四川', '雅安', "Ya'an", 30.01, 103.04],
  ['四川', '巴中', 'Bazhong', 31.87, 106.75],
  ['四川', '资阳', 'Ziyang', 30.12, 104.63],
  ['四川', '阿坝', 'Aba', 31.9, 102.22, '藏族羌族自治州'],
  ['四川', '甘孜', 'Garze', 30.05, 101.96, '藏族自治州'],
  ['四川', '凉山', 'Liangshan', 27.89, 102.27, '彝族自治州'],

  // 贵州
  ['贵州', '贵阳', 'Guiyang', 26.65, 106.63],
  ['贵州', '六盘水', 'Liupanshui', 26.59, 104.83],
  ['贵州', '遵义', 'Zunyi', 27.73, 106.93],
  ['贵州', '安顺', 'Anshun', 26.25, 105.95],
  ['贵州', '毕节', 'Bijie', 27.3, 105.29],
  ['贵州', '铜仁', 'Tongren', 27.72, 109.19],
  ['贵州', '黔西南', 'Qianxinan', 25.09, 104.9, '布依族苗族自治州'],
  ['贵州', '黔东南', 'Qiandongnan', 26.58, 107.98, '苗族侗族自治州'],
  ['贵州', '黔南', 'Qiannan', 26.25, 107.52, '布依族苗族自治州'],

  // 云南
  ['云南', '昆明', 'Kunming', 25.04, 102.72],
  ['云南', '曲靖', 'Qujing', 25.49, 103.8],
  ['云南', '玉溪', 'Yuxi', 24.35, 102.54],
  ['云南', '保山', 'Baoshan', 25.11, 99.17],
  ['云南', '昭通', 'Zhaotong', 27.34, 103.72],
  ['云南', '丽江', 'Lijiang', 26.87, 100.23],
  ['云南', '普洱', "Pu'er", 22.83, 100.97],
  ['云南', '临沧', 'Lincang', 23.88, 100.09],
  ['云南', '楚雄', 'Chuxiong', 25.04, 101.55, '彝族自治州'],
  ['云南', '红河', 'Honghe', 23.36, 103.38, '哈尼族彝族自治州'],
  ['云南', '文山', 'Wenshan', 23.37, 104.24, '壮族苗族自治州'],
  ['云南', '西双版纳', 'Xishuangbanna', 22.01, 100.8, '傣族自治州'],
  ['云南', '大理', 'Dali', 25.61, 100.27, '白族自治州'],
  ['云南', '德宏', 'Dehong', 24.43, 98.58, '傣族景颇族自治州'],
  ['云南', '怒江', 'Nujiang', 25.85, 98.85, '傈僳族自治州'],
  ['云南', '迪庆', 'Diqing', 27.82, 99.7, '藏族自治州'],

  // 西藏
  ['西藏', '拉萨', 'Lhasa', 29.65, 91.17],
  ['西藏', '日喀则', 'Rikaze', 29.27, 88.88],
  ['西藏', '昌都', 'Changdu', 31.14, 97.17],
  ['西藏', '林芝', 'Linzhi', 29.65, 94.36],
  ['西藏', '山南', 'Shannan', 29.24, 91.77],
  ['西藏', '那曲', 'Naqu', 31.48, 92.05],
  ['西藏', '阿里', 'Ali', 32.5, 80.11, '地区'],

  // 陕西
  ['陕西', '西安', "Xi'an", 34.34, 108.94],
  ['陕西', '铜川', 'Tongchuan', 34.9, 108.95],
  ['陕西', '宝鸡', 'Baoji', 34.36, 107.24],
  ['陕西', '咸阳', 'Xianyang', 34.33, 108.71],
  ['陕西', '渭南', 'Weinan', 34.5, 109.51],
  ['陕西', '延安', "Yan'an", 36.59, 109.49],
  ['陕西', '汉中', 'Hanzhong', 33.07, 107.02],
  ['陕西', '榆林', 'Yulin', 38.29, 109.73],
  ['陕西', '安康', 'Ankang', 32.69, 109.03],
  ['陕西', '商洛', 'Shangluo', 33.87, 109.94],

  // 甘肃
  ['甘肃', '兰州', 'Lanzhou', 36.06, 103.83],
  ['甘肃', '嘉峪关', 'Jiayuguan', 39.77, 98.29],
  ['甘肃', '金昌', 'Jinchang', 38.52, 102.19],
  ['甘肃', '白银', 'Baiyin', 36.54, 104.14],
  ['甘肃', '天水', 'Tianshui', 34.58, 105.72],
  ['甘肃', '武威', 'Wuwei', 37.93, 102.64],
  ['甘肃', '张掖', 'Zhangye', 38.93, 100.45],
  ['甘肃', '平凉', 'Pingliang', 35.54, 106.67],
  ['甘肃', '酒泉', 'Jiuquan', 39.73, 98.49],
  ['甘肃', '庆阳', 'Qingyang', 35.71, 107.64],
  ['甘肃', '定西', 'Dingxi', 35.58, 104.63],
  ['甘肃', '陇南', 'Longnan', 33.4, 104.92],
  ['甘肃', '临夏', 'Linxia', 35.6, 103.21, '回族自治州'],
  ['甘肃', '甘南', 'Gannan', 34.98, 102.91, '藏族自治州'],

  // 青海
  ['青海', '西宁', 'Xining', 36.62, 101.78],
  ['青海', '海东', 'Haidong', 36.48, 102.4],
  ['青海', '海北', 'Haibei', 36.95, 100.9, '藏族自治州'],
  ['青海', '黄南', 'Huangnan', 35.52, 102.02, '藏族自治州'],
  ['青海', '海南', 'Hainan Tibetan', 36.28, 100.62, '藏族自治州'],
  ['青海', '果洛', 'Golog', 34.47, 100.24, '藏族自治州'],
  ['青海', '玉树', 'Yushu', 33.0, 97.01, '藏族自治州'],
  ['青海', '海西', 'Haixi', 37.37, 97.37, '蒙古族藏族自治州'],

  // 宁夏
  ['宁夏', '银川', 'Yinchuan', 38.49, 106.23],
  ['宁夏', '石嘴山', 'Shizuishan', 39.01, 106.38],
  ['宁夏', '吴忠', 'Wuzhong', 37.99, 106.2],
  ['宁夏', '固原', 'Guyuan', 36.02, 106.24],
  ['宁夏', '中卫', 'Zhongwei', 37.5, 105.19],

  // 新疆
  ['新疆', '乌鲁木齐', 'Urumqi', 43.83, 87.62],
  ['新疆', '克拉玛依', 'Karamay', 45.58, 84.89],
  ['新疆', '吐鲁番', 'Turpan', 42.95, 89.19],
  ['新疆', '哈密', 'Hami', 42.83, 93.51],
  ['新疆', '昌吉', 'Changji', 44.01, 87.31, '回族自治州'],
  ['新疆', '博尔塔拉', 'Bortala', 44.91, 82.07, '蒙古自治州'],
  ['新疆', '巴音郭楞', 'Bayingolin', 41.76, 86.15, '蒙古自治州'],
  ['新疆', '克孜勒苏', 'Kizilsu', 39.71, 76.17, '柯尔克孜自治州'],
  ['新疆', '伊犁', 'Ili', 43.92, 81.32, '哈萨克自治州'],
  ['新疆', '和田', 'Hotan', 37.11, 79.92, '地区'],
  ['新疆', '阿克苏', 'Aksu', 41.17, 80.26, '地区'],
  ['新疆', '喀什', 'Kashgar', 39.47, 75.99, '地区'],
  ['新疆', '塔城', 'Tacheng', 46.75, 82.98, '地区'],
  ['新疆', '阿勒泰', 'Altay', 47.85, 88.14, '地区'],

  // Taiwan, Hong Kong, Macau
  ['台湾', '台北', 'Taipei', 25.03, 121.57],
  ['台湾', '新北', 'New Taipei', 25.01, 121.47],
  ['台湾', '桃园', 'Taoyuan', 24.99, 121.3],
  ['台湾', '台中', 'Taichung', 24.15, 120.67],
  ['台湾', '台南', 'Tainan', 22.99, 120.21],
  ['台湾', '高雄', 'Kaohsiung', 22.63, 120.3],
  ['台湾', '基隆', 'Keelung', 25.13, 121.74],
  ['台湾', '新竹', 'Hsinchu', 24.8, 120.97],
  ['台湾', '嘉义', 'Chiayi', 23.48, 120.45],
  ['香港', '香港', 'Hong Kong', 22.32, 114.17, ''],
  ['澳门', '澳门', 'Macau', 22.2, 113.54, ''],
];

/**
 * Divisions that were prefecture-level before recent mergers. Births in these
 * places are real, so they are kept as extra entries and are not counted in
 * the current-division totals above.
 */
export const CN_HISTORICAL: readonly PrefectureRow[] = [
  ['山东', '莱芜', 'Laiwu', 36.21, 117.68],
  ['安徽', '巢湖', 'Chaohu', 31.6, 117.87],
];

/** Old or common names that point at a current entry, as alias -> short name. */
export const CN_NAME_ALIASES: Readonly<Record<string, string>> = {
  襄樊: '襄阳',
  海南州: '海南',
  香港特别行政区: '香港',
  澳门特别行政区: '澳门',
};

/**
 * Short names that collide with a province. Bare, they are not resolved to the
 * prefecture, because "海南" almost always means Hainan province.
 */
export const CN_BARE_NAME_BLOCKLIST: ReadonlySet<string> = new Set(['海南']);

export function officialName(row: PrefectureRow): string {
  return `${row[1]}${row[5] ?? '市'}`;
}

export function prefectureKind(row: PrefectureRow): PrefectureKind {
  const [province, short, , , , suffix] = row;
  if (CN_SPECIAL_REGIONS.includes(province)) return 'special';
  if (suffix === undefined) {
    return CN_MUNICIPALITIES.includes(province) && short === province ? 'municipality' : 'city';
  }
  if (suffix.endsWith('自治州')) return 'autonomous-prefecture';
  if (suffix === '地区') return 'region';
  if (suffix === '盟') return 'league';
  return 'special';
}
