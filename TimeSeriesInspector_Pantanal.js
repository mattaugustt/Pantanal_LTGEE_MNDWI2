/**importar os pontos: 
1 - mudou;
2 - não mudou;
colunas: antes - depois - ano da mudança
ano da mudança - informar o ano da mudança
**/

// IMPORTAÇÃO PONTOS PANTANAL:
// antigo
// var pontos_mudou = ee.FeatureCollection("projects/ee-mattaugustt/assets/mudou_pantanal");
// var pontos_nao_mudou = ee.FeatureCollection("projects/ee-mattaugustt/assets/nao_mudou_pantanal");

// var tst4 = pontos_mudou.merge(pontos_nao_mudou);

// novo
// IMPORTAÇÃO PONTOS PANTANAL (Base Unificada):
var pontos_validacao = ee.FeatureCollection("projects/ee-mataugusto1999/assets/pontos_novos_validacao_pantanal");

// Filtra os pontos com base no campo 'classifica'
var pontos_mudou = pontos_validacao.filter(ee.Filter.eq('classifica', 1));
print('pontos mundou: ', pontos_mudou.size());

var pontos_nao_mudou = pontos_validacao.filter(ee.Filter.eq('classifica', 2));
print('pontos não mundou: ', pontos_nao_mudou.size());

// Mantém a variável tst4 (que recebe a coleção completa) para não quebrar dependências futuras no código
var tst4 = pontos_validacao;


// IMPORTAÇÃO RASTER RECLASSIFICADO MUDANÇA/NÃO MUDANÇA
var img = ee.Image("projects/ee-mataugusto1999/assets/ltgee_pantanal_validacao_corrigida");

// IMPORTAÇÃO SHAPE PANTANAL
var pantanal = ee.FeatureCollection("projects/ee-mattaugustt/assets/Pantanal");

var paletaLTGEE = {bands: 'b1', gamma: 1, max: 2, min: 1, opacity: 1, palette: ["000000","ff0000"]}
Map.addLayer(img, {}, "Classes Pantanal 1 e 2", false);

Map.addLayer(pantanal, {}, "Pantanal Shape", false);
Map.addLayer(pontos_mudou, {color: 'yellow'}, 'Mudou');
Map.addLayer(pontos_nao_mudou, {color: 'orange'}, 'Não Mudou', false);
// Map.addLayer(nao_mudou_nao_mudou, {color: 'white'}, 'pontos já classificados', false);

/*Author:He Yin
  Email:hyinhe@gmail.com
  Date:26-Oct-2018
  
  Purpose: A tool for plotting NDVI, BSI (bare soil index) and Tasseled Cap transformation (Brightness, Greenness and Wetness) time series from Landsat SR and Sentinel 2 TOA time series; 
           visual interpretation of cloud-free Landsat SR imgery.
           You can also draw points/polygons directly on the imagery to collect training data for classification
           There are 5 windows/maps, from the left to the right: 
           The 1st window shows Goole Earth imagery
           The 2nd window shows the least clouded imagery for the period start1-end1
           The 3rd window shows the least clouded imagery for the period start2-end2
           The 4th window shows the least clouded imagery for the period start-end
           The 5th window shows the NDVI, BSI, wetness and brightness temporal profile during the period start-end
  Usage: Run the codes, then click anywhere on the first window
  Parameters:
           locat: longitude; latitude
           period: start, end; startmonth, endmonth
           Kernal size: whether NDVI value from a single pixel (30) or the mean value of the 3*3 (90) Landsat pixel should be plotted
           panelsize:the window size of the NDVI time series
           cloudness: 0: least clouded imagery. 1: second least clouded imagery. 2: third least clouded imagery, etc.
           
*/

/*Commit: Pedro de Castro
  Email: pbastosd@gmail.com
  Date: 08-March-2021
  Changes: 
          The 4th window was removed.
          Names Spring and Autumn were changed to Rain season and Dry season
*/

/*Commit / Adaptação: Matheus Augusto
  Email: mataugusto1999@gmail.com
  Repositório Original: https://github.com/hyinhe/GEE-codes/blob/master/Landsat_Sentinel_2_time_series_viewer.js
  Data: 2025
  Changes: 
          1. Integração de dados de validação de interpretação para o bioma Pantanal:
             importação e visualização de pontos amostrais unificados ('pontos_novos_validacao_pantanal')
             filtrados por classes de dinâmica (Classe 1 = Mudou [amarelo], Classe 2 = Não Mudou [laranja]).
          2. Adição de camada raster reclassificada de validação do LandTrendr ('ltgee_pantanal_validacao_corrigida')
             e sobreposição vetorial do limite do bioma Pantanal.
          3. Reconfiguração da localização inicial do mapa para coordenadas centrais no Pantanal (-56.2296, -18.0500).
          4. Extensão do período de análise temporal das coleções Landsat (L5, L7, L8 e L9) e Sentinel-2 para 1984-2024
             (alinhado ao mapeamento LandTrendr, contemplando a janela de estiagem de 2024).
          5. Aplicação dos fatores de escala (0.0000275) e deslocamento radiométrico (-0.2) da Landsat Collection 2
             em todas as coleções Landsat (gráficos e painéis cartográficos), garantindo consistência com o LandTrendrCustom.js.
          6. Inclusão da coleção Landsat 9 (LANDSAT/LC09/C02/T1_L2) nos gráficos temporais e nos mapas comparativos.
          7. Implementação das rotinas de cálculo do índice hídrico MNDWI2 (Xu, 2006 adaptado com bandas Green e SWIR2)
             para coleções Landsat 8/9 (SR_B3 e SR_B7), Landsat 4/5/7 (B2 e B7) e Sentinel-2 TOA (B3 e B12).
          8. Customização dos painéis cartográficos comparativos para renderizar o MNDWI2 escalado com rampa de cores temática
             (azul = água, branco = úmido, vermelho = seco) para períodos de contraste histórico (estiagem 1985 vs 2010),
             com rótulos reais das cenas exibidas obtidos via .evaluate().
          9. Incorporação do gráfico de perfil temporal do MNDWI2 ('mndwi2Chart', faixa [-1, 1]) no painel interativo de inspeção.
*/

////Parameters definition 
//pick up an initial location
  var locat = ee.Geometry.Point(-56.229634530587695, -18.050042610626893); //point we have discussed

//Select the imgery during which period for plotting NDVI/MNDWI2 time series (first to my right)
//Alinhado ao período do mapeamento LandTrendr (1984-2024, incluindo a estiagem de 2024)
  var start='1984-01-01';
  var end='2024-12-31';
//Select rain season imagery for the second window
  var start1='1984-01-01';
  var end1='1999-12-31'; 
//Select dry season imagery for the third window
  var start2='2010-01-01';
  var end2='2024-12-31';

//Defined the months for plotting NDVI/MNDWI2 time series (1:Jan, 12:Dec)
//Para restringir apenas à janela de estiagem do LandTrendr (maio-setembro), altere para 5 e 9
  var startmonth= ee.Number(1);
  var endmonth=  ee.Number(12);

//Define the wondow size, 90 is a kernal size of three Landsat pixels
  var kernalsize =ee.Number(30);

//Define the size of the NDVI time series inspector panel
  var panelsize ='500px';

//select *th clouded imagery for the first window. For instant, 0 indicate the least clouded imagery, 
//1 indicates the second least clouded imagery; 2 indicates the third least clouded imagery, etc.
  var cloudness=ee.Number(0);

////Radiometric scaling (Landsat Collection 2 Level-2 SR)
// Aplica fator multiplicativo (0.0000275) e deslocamento aditivo (-0.2) oficiais da USGS Collection 2.
// Limita valores negativos espúrios de reflectância a 0 (compatível com scaleLTdata/toUint16 do LandTrendrCustom.js)
// e preserva todas as propriedades da imagem (system:time_start, system:index, CLOUD_COVER) via addBands(..., true).
  var applyScaleFactorsLandsat = function(image) {
    var opticalBands = image.select('SR_B.').multiply(0.0000275).add(-0.2).max(0);
    return image.addBands(opticalBands, null, true);
  };

////Cloud masking and caculate NDVI/MNDWI2
//cloud mask for L8 and L9 (OLI / OLI-2), check https://landsat.usgs.gov/landsat-surface-reflectance-quality-assessment
  var cloudMaskL8 = function(image) {
  var qa = image.select('QA_PIXEL');
  var cloud = qa.bitwiseAnd(1 << 5)              
                .and(qa.bitwiseAnd(1 << 6).or(qa.bitwiseAnd(1 << 7))) 
                .or(qa.bitwiseAnd(1 << 4))
                .or(qa.bitwiseAnd(1 << 3))  
                .or(qa.bitwiseAnd(1 << 8).and(qa.bitwiseAnd(1 << 9)));   
 // var mask2 = image.mask().reduce(ee.Reducer.min());
  return applyScaleFactorsLandsat(image)
      .select(['SR_B2','SR_B3','SR_B4','SR_B5','SR_B6','SR_B7'],['blue', 'green', 'red', 'nir', 'swir1', 'swir2'])
      .updateMask(cloud.not())//.updateMask(mask2)
};
//Calculate NDVI
  var addNDVI= function(image){
  var ndvi =image.normalizedDifference(['nir','red']).rename('L8_SR_NDVI');
  return image.addBands(ndvi);
};
//   var addNDBI= function(image){
//   var ndbi =image.normalizedDifference(['swir2','nir']).rename('L8_SR_NDBI');
//   return image.addBands(ndbi); //podemos utilizar swir 1 ou 2.
// };
//implementando pro mndwi2:
var addMNDWI2= function(image){
  var mndwi2 =image.normalizedDifference(['green','swir2']).rename('L8_SR_MNDWI2');
  return image.addBands(mndwi2); //mndwi2 - swir 2.
};
var bsiL8=function(image){
  var bsi=image.select('swir2').add(image.select('red'))
        .subtract(image.select('nir')).subtract(image.select('blue'))
        .divide(image.select('swir2').add(image.select('red'))
        .add(image.select('nir')).add(image.select('blue')))
        .rename('L8_SR_bsi');
        return image.addBands(bsi);
};
 var wetnessL8 = function(image){
  var wet= image.expression(
        '10000 * ((BLUE * 0.0315) + (GREEN * 0.2021) + (RED * 0.3102) + (NIR * 0.1594) + (SWIR1 * -0.6806) + (SWIR2 * -0.6109))', {
          'SWIR2': image.select('swir2'),
          'SWIR1': image.select('swir1'),
          'NIR': image.select('nir'),
          'RED': image.select('red'),
          'GREEN': image.select('green'),
          'BLUE': image.select('blue')
      }).rename('L8_SR_wetness');    
      return image.addBands(wet);
};
var brightnessL8 = function(image){
  var bright= image.expression(
    '10000 * ((BLUE * 0.2043) + (GREEN * 0.4158) + (RED * 0.5524) + (NIR * 0.5741) + (SWIR1 * 0.3124) + (SWIR2 * 0.2303))', {
          'SWIR2': image.select('swir2'),
          'SWIR1': image.select('swir1'),
          'NIR': image.select('nir'),
          'RED': image.select('red'),
          'GREEN': image.select('green'),
          'BLUE': image.select('blue')
      }).rename('L8_SR_brightness');
  return image.addBands(bright);
};     
var greenessL8 = function(image){
  var green= image.expression(
    '10000 * ((BLUE * -0.1603) + (GREEN * -0.2819) + (RED * -0.4934) + (NIR * 0.7940) + (SWIR1 * -0.0002) + (SWIR2 * -0.1446))', {
          'SWIR2': image.select('swir2'),
          'SWIR1': image.select('swir1'),
          'NIR': image.select('nir'),
          'RED': image.select('red'),
          'GREEN': image.select('green'),
          'BLUE': image.select('blue')
      }).rename('L8_SR_greeness');
  return image.addBands(green);
};   
//Apply the cloud mask on L8
  var collectionL8_ndvi = ee.ImageCollection('LANDSAT/LC08/C02/T1_L2')
    .filterDate(start, end)
    .filter(ee.Filter.calendarRange(startmonth,endmonth,'month'))
    .map(cloudMaskL8)
    .map(addNDVI)
    .map(bsiL8)
    .select('L8_SR_NDVI');
  // var collectionL8_ndbi = ee.ImageCollection('LANDSAT/LC08/C02/T1_L2')
  //   .filterDate(start, end)
  //   .filter(ee.Filter.calendarRange(startmonth,endmonth,'month'))
  //   .map(cloudMaskL8)
  //   .map(addNDBI)
  //   .map(bsiL8)
  //   .select('L8_SR_NDBI');
  var collectionL8_mndwi2 = ee.ImageCollection('LANDSAT/LC08/C02/T1_L2')
    .filterDate(start, end)
    .filter(ee.Filter.calendarRange(startmonth,endmonth,'month'))
    .map(cloudMaskL8)
    .map(addMNDWI2)
    .map(bsiL8)
    .select('L8_SR_MNDWI2');
  var collectionL8_bsi = ee.ImageCollection('LANDSAT/LC08/C02/T1_L2')
    .filterDate(start, end)
    .filter(ee.Filter.calendarRange(startmonth,endmonth,'month'))
    .map(cloudMaskL8)
    .map(addNDVI)
    .map(bsiL8)
    .select('L8_SR_bsi');
  var collectionL8_wet = ee.ImageCollection('LANDSAT/LC08/C02/T1_L2')
    .filterDate(start, end)
    .filter(ee.Filter.calendarRange(startmonth,endmonth,'month'))
    .map(cloudMaskL8)
    .map(wetnessL8)
    .select('L8_SR_wetness'); 
  var collectionL8_bright = ee.ImageCollection('LANDSAT/LC08/C02/T1_L2')
    .filterDate(start, end)
    .filter(ee.Filter.calendarRange(startmonth,endmonth,'month'))
    .map(cloudMaskL8)
    .map(brightnessL8)
    .select('L8_SR_brightness');     
  var collectionL8_green = ee.ImageCollection('LANDSAT/LC08/C02/T1_L2')
    .filterDate(start, end)
    .filter(ee.Filter.calendarRange(startmonth,endmonth,'month'))
    .map(cloudMaskL8)
    .map(greenessL8)
    .select('L8_SR_greeness');  

////Landsat 9 (OLI-2) - mesma estrutura de bandas e QA_PIXEL do Landsat 8
  var addNDVI_L9 = function(image){
    var ndvi = image.normalizedDifference(['nir','red']).rename('L9_SR_NDVI');
    return image.addBands(ndvi);
  };
  var addMNDWI2_L9 = function(image){
    var mndwi2 = image.normalizedDifference(['green','swir2']).rename('L9_SR_MNDWI2');
    return image.addBands(mndwi2);
  };
  var bsiL9 = function(image){
    var bsi = image.select('swir2').add(image.select('red'))
          .subtract(image.select('nir')).subtract(image.select('blue'))
          .divide(image.select('swir2').add(image.select('red'))
          .add(image.select('nir')).add(image.select('blue')))
          .rename('L9_SR_bsi');
    return image.addBands(bsi);
  };
  var wetnessL9 = function(image){
    var wet = image.expression(
          '10000 * ((BLUE * 0.0315) + (GREEN * 0.2021) + (RED * 0.3102) + (NIR * 0.1594) + (SWIR1 * -0.6806) + (SWIR2 * -0.6109))', {
            'SWIR2': image.select('swir2'),
            'SWIR1': image.select('swir1'),
            'NIR': image.select('nir'),
            'RED': image.select('red'),
            'GREEN': image.select('green'),
            'BLUE': image.select('blue')
        }).rename('L9_SR_wetness');
    return image.addBands(wet);
  };
  var brightnessL9 = function(image){
    var bright = image.expression(
          '10000 * ((BLUE * 0.2043) + (GREEN * 0.4158) + (RED * 0.5524) + (NIR * 0.5741) + (SWIR1 * 0.3124) + (SWIR2 * 0.2303))', {
            'SWIR2': image.select('swir2'),
            'SWIR1': image.select('swir1'),
            'NIR': image.select('nir'),
            'RED': image.select('red'),
            'GREEN': image.select('green'),
            'BLUE': image.select('blue')
        }).rename('L9_SR_brightness');
    return image.addBands(bright);
  };
  var greenessL9 = function(image){
    var green = image.expression(
          '10000 * ((BLUE * -0.1603) + (GREEN * -0.2819) + (RED * -0.4934) + (NIR * 0.7940) + (SWIR1 * -0.0002) + (SWIR2 * -0.1446))', {
            'SWIR2': image.select('swir2'),
            'SWIR1': image.select('swir1'),
            'NIR': image.select('nir'),
            'RED': image.select('red'),
            'GREEN': image.select('green'),
            'BLUE': image.select('blue')
        }).rename('L9_SR_greeness');
    return image.addBands(green);
  };

  var collectionL9_ndvi = ee.ImageCollection('LANDSAT/LC09/C02/T1_L2')
    .filterDate(start, end)
    .filter(ee.Filter.calendarRange(startmonth,endmonth,'month'))
    .map(cloudMaskL8)
    .map(addNDVI_L9)
    .select('L9_SR_NDVI');
  var collectionL9_mndwi2 = ee.ImageCollection('LANDSAT/LC09/C02/T1_L2')
    .filterDate(start, end)
    .filter(ee.Filter.calendarRange(startmonth,endmonth,'month'))
    .map(cloudMaskL8)
    .map(addMNDWI2_L9)
    .select('L9_SR_MNDWI2');
  var collectionL9_bsi = ee.ImageCollection('LANDSAT/LC09/C02/T1_L2')
    .filterDate(start, end)
    .filter(ee.Filter.calendarRange(startmonth,endmonth,'month'))
    .map(cloudMaskL8)
    .map(bsiL9)
    .select('L9_SR_bsi');
  var collectionL9_wet = ee.ImageCollection('LANDSAT/LC09/C02/T1_L2')
    .filterDate(start, end)
    .filter(ee.Filter.calendarRange(startmonth,endmonth,'month'))
    .map(cloudMaskL8)
    .map(wetnessL9)
    .select('L9_SR_wetness');
  var collectionL9_bright = ee.ImageCollection('LANDSAT/LC09/C02/T1_L2')
    .filterDate(start, end)
    .filter(ee.Filter.calendarRange(startmonth,endmonth,'month'))
    .map(cloudMaskL8)
    .map(brightnessL9)
    .select('L9_SR_brightness');
  var collectionL9_green = ee.ImageCollection('LANDSAT/LC09/C02/T1_L2')
    .filterDate(start, end)
    .filter(ee.Filter.calendarRange(startmonth,endmonth,'month'))
    .map(cloudMaskL8)
    .map(greenessL9)
    .select('L9_SR_greeness');

//cloud mask for L4-7
  var cloudMaskL457 = function(image) {
  var qa = image.select('QA_PIXEL');
  var cloud = qa.bitwiseAnd(1 << 5)
          .and(qa.bitwiseAnd(1 << 7))
          .or(qa.bitwiseAnd(1 << 3))
          .or(qa.bitwiseAnd(1 << 4))

// Remove edge pixels that don't occur in all bands
 //var mask2 = image.mask().reduce(ee.Reducer.min());
  return applyScaleFactorsLandsat(image)
    .select(['SR_B1', 'SR_B2', 'SR_B3', 'SR_B4', 'SR_B5', 'SR_B7'], // change band names
    ['blue', 'green', 'red', 'nir', 'swir1', 'swir2'])
  .updateMask(cloud.not())//.updateMask(mask2)
};
  var addNDVI= function(image){
  var ndvi =image.normalizedDifference(['nir','red']).rename('L5_7_SR_NDVI');
  return image.addBands(ndvi);
};

// var addNDBI= function(image){
//   var ndbi =image.normalizedDifference(['swir1','nir']).rename('L5_7_SR_NDBI');
//   return image.addBands(ndbi);
// };
// MNDWI2
var addMNDWI2= function(image){
  var mndwi2 =image.normalizedDifference(['green','swir2']).rename('L5_7_SR_MNDWI2');
  return image.addBands(mndwi2);
};

var bsiL7=function(image){
  var bsi=image.select('swir2').add(image.select('red'))
        .subtract(image.select('nir')).subtract(image.select('blue'))
        .divide(image.select('swir2').add(image.select('red'))
        .add(image.select('nir')).add(image.select('blue')))
        .rename('L5_7_SR_bsi');
        return image.addBands(bsi);
};
var wetL7 = function(image){
  var wet= image.expression(
        '10000 * ((BLUE * 0.0315) + (GREEN * 0.2021) + (RED * 0.3102) + (NIR * 0.1594) + (SWIR1 * -0.6806) + (SWIR2 * -0.6109))', {
          'SWIR2': image.select('swir2'),
          'SWIR1': image.select('swir1'),
          'NIR': image.select('nir'),
          'RED': image.select('red'),
          'GREEN': image.select('green'),
          'BLUE': image.select('blue')
      }).rename('L4_7_SR_wetness');    
      return image.addBands(wet);
};
var brightL7 = function(image){
  var bright= image.expression(
          '10000 * ((BLUE * 0.2043) + (GREEN * 0.4158) + (RED * 0.5524) + (NIR * 0.5741) + (SWIR1 * 0.3124) + (SWIR2 * 0.2303))', {
          'SWIR2': image.select('swir2'),
          'SWIR1': image.select('swir1'),
          'NIR': image.select('nir'),
          'RED': image.select('red'),
          'GREEN': image.select('green'),
          'BLUE': image.select('blue')
      }).rename('L4_7_SR_brightness');    
      return image.addBands(bright);
};
var greenL7 = function(image){
  var green= image.expression(
    '10000 * ((BLUE * -0.1603) + (GREEN * -0.2819) + (RED * -0.4934) + (NIR * 0.7940) + (SWIR1 * -0.0002) + (SWIR2 * -0.1446))', {
          'SWIR2': image.select('swir2'),
          'SWIR1': image.select('swir1'),
          'NIR': image.select('nir'),
          'RED': image.select('red'),
          'GREEN': image.select('green'),
          'BLUE': image.select('blue')
      }).rename('L4_7_SR_greeness');    
      return image.addBands(green);
};

//Calculate NDVI, NDBI, MNDWI2, bsi, TC (brightness, greenness and wetness) from L7 and L5
  var collectionL7_ndvi = ee.ImageCollection('LANDSAT/LE07/C02/T1_L2')
    .filterDate(start, end)
    .filter(ee.Filter.calendarRange(startmonth,endmonth,'month'))
    .map(cloudMaskL457)
    .map(addNDVI)
    .map(bsiL7)
    .select('L5_7_SR_NDVI');  
  var collectionL5_ndvi = ee.ImageCollection('LANDSAT/LT05/C02/T1_L2')
    .filterDate(start, end)
   .filter(ee.Filter.calendarRange(startmonth,endmonth,'month'))
    .map(cloudMaskL457)
    .map(addNDVI)
    .map(bsiL7)
    .select('L5_7_SR_NDVI');    
  var collectionL4_ndvi = ee.ImageCollection('LANDSAT/LT04/C02/T1_L2')
    .filterDate(start, end)
   .filter(ee.Filter.calendarRange(startmonth,endmonth,'month'))
    .map(cloudMaskL457)
    .map(addNDVI)
    .map(bsiL7)
    .select('L5_7_SR_NDVI');    
  // var collectionL7_ndbi = ee.ImageCollection('LANDSAT/LE07/C02/T1_L2')
  //   .filterDate(start, end)
  //   .filter(ee.Filter.calendarRange(startmonth,endmonth,'month'))
  //   .map(cloudMaskL457)
  //   .map(addNDBI)
  //   .map(bsiL7)
  //   .select('L5_7_SR_NDBI');
     var collectionL7_mndwi2 = ee.ImageCollection('LANDSAT/LE07/C02/T1_L2')
    .filterDate(start, end)
    .filter(ee.Filter.calendarRange(startmonth,endmonth,'month'))
    .map(cloudMaskL457)
    .map(addMNDWI2)
    .map(bsiL7)
    .select('L5_7_SR_MNDWI2');
  // var collectionL5_ndbi = ee.ImageCollection('LANDSAT/LT05/C02/T1_L2')
  //   .filterDate(start, end)
  //   .filter(ee.Filter.calendarRange(startmonth,endmonth,'month'))
  //   .map(cloudMaskL457)
  //   .map(addNDBI)
  //   .map(bsiL7)
  //   .select('L5_7_SR_NDBI');  
    var collectionL5_mndwi2 = ee.ImageCollection('LANDSAT/LT05/C02/T1_L2')
    .filterDate(start, end)
    .filter(ee.Filter.calendarRange(startmonth,endmonth,'month'))
    .map(cloudMaskL457)
    .map(addMNDWI2)
    .map(bsiL7)
    .select('L5_7_SR_MNDWI2');  
  // var collectionL4_ndbi = ee.ImageCollection('LANDSAT/LT04/C02/T1_L2')
  //   .filterDate(start, end)
  //   .filter(ee.Filter.calendarRange(startmonth,endmonth,'month'))
  //   .map(cloudMaskL457)
  //   .map(addNDBI)
  //   .map(bsiL7)
  //   .select('L5_7_SR_NDBI');    
    var collectionL4_mndwi2 = ee.ImageCollection('LANDSAT/LT04/C02/T1_L2')
    .filterDate(start, end)
    .filter(ee.Filter.calendarRange(startmonth,endmonth,'month'))
    .map(cloudMaskL457)
    .map(addMNDWI2)
    .map(bsiL7)
    .select('L5_7_SR_MNDWI2');    
  
  var collectionL7_bsi = ee.ImageCollection('LANDSAT/LE07/C02/T1_L2')
    .filterDate(start, end)
    .filter(ee.Filter.calendarRange(startmonth,endmonth,'month'))
    .map(cloudMaskL457)
    .map(addNDVI)
    .map(bsiL7)
    .select('L5_7_SR_bsi');   
  var collectionL5_bsi = ee.ImageCollection('LANDSAT/LT05/C02/T1_L2')
    .filterDate(start, end)
   .filter(ee.Filter.calendarRange(startmonth,endmonth,'month'))
    .map(cloudMaskL457)
    .map(addNDVI)
    .map(bsiL7)
    .select('L5_7_SR_bsi');
  var collectionL7_wet = ee.ImageCollection('LANDSAT/LE07/C02/T1_L2')
    .filterDate(start, end)
    .filter(ee.Filter.calendarRange(startmonth,endmonth,'month'))
    .map(cloudMaskL457)
    .map(wetL7)
    .select('L4_7_SR_wetness');   
  var collectionL5_wet = ee.ImageCollection('LANDSAT/LT05/C02/T1_L2')
    .filterDate(start, end)
   .filter(ee.Filter.calendarRange(startmonth,endmonth,'month'))
    .map(cloudMaskL457)
    .map(wetL7)
    .select('L4_7_SR_wetness');    
  var collectionL4_wet = ee.ImageCollection('LANDSAT/LT04/C02/T1_L2')
    .filterDate(start, end)
   .filter(ee.Filter.calendarRange(startmonth,endmonth,'month'))
    .map(cloudMaskL457)
    .map(wetL7)
    .select('L4_7_SR_wetness');    
  var collectionL7_bright = ee.ImageCollection('LANDSAT/LE07/C02/T1_L2')
    .filterDate(start, end)
    .filter(ee.Filter.calendarRange(startmonth,endmonth,'month'))
    .map(cloudMaskL457)
    .map(brightL7)
    .select('L4_7_SR_brightness');  
  var collectionL5_bright = ee.ImageCollection('LANDSAT/LT05/C02/T1_L2')
    .filterDate(start, end)
   .filter(ee.Filter.calendarRange(startmonth,endmonth,'month'))
    .map(cloudMaskL457)
    .map(brightL7)
    .select('L4_7_SR_brightness');    
  var collectionL4_bright = ee.ImageCollection('LANDSAT/LT04/C02/T1_L2')
    .filterDate(start, end)
   .filter(ee.Filter.calendarRange(startmonth,endmonth,'month'))
    .map(cloudMaskL457)
    .map(brightL7)
    .select('L4_7_SR_brightness');
  var collectionL7_green = ee.ImageCollection('LANDSAT/LE07/C02/T1_L2')
    .filterDate(start, end)
    .filter(ee.Filter.calendarRange(startmonth,endmonth,'month'))
    .map(cloudMaskL457)
    .map(greenL7)
    .select('L4_7_SR_greeness');    
  var collectionL5_green = ee.ImageCollection('LANDSAT/LT05/C02/T1_L2')
    .filterDate(start, end)
   .filter(ee.Filter.calendarRange(startmonth,endmonth,'month'))
    .map(cloudMaskL457)
    .map(greenL7)
    .select('L4_7_SR_greeness');   
  var collectionL4_green = ee.ImageCollection('LANDSAT/LT04/C02/T1_L2')
    .filterDate(start, end)
   .filter(ee.Filter.calendarRange(startmonth,endmonth,'month'))
    .map(cloudMaskL457)
    .map(greenL7)
    .select('L4_7_SR_greeness');

// Function to mask clouds using the Sentinel-2 QA band.
  function maskS2clouds(image) {
  var qa = image.select('QA60')
  var cloudBitMask = 1 << 10;
  var cirrusBitMask = 1 << 11;
  var mask = qa.bitwiseAnd(cloudBitMask).eq(0).and(
             qa.bitwiseAnd(cirrusBitMask).eq(0))

// Return the masked and scaled data, without the QA bands.
  return image.updateMask(mask).divide(10000)
      .select("B.*")
      .copyProperties(image, ["system:time_start"])
}
// Caculate Sentinel 2 TOA NDVI, basi and TC
  var addNDVI= function(image){
  var ndvi =image.normalizedDifference(['B8A','B4']).rename('S2_TOA_NDVI');
  return image.addBands(ndvi);
};

// Caculate Sentinel 2 TOA NDVI, basi and TC
//   var addNDBI= function(image){
//   var ndbi =image.normalizedDifference(['B11','B8']).rename('S2_TOA_NDBI');
//   return image.addBands(ndbi); //pode se usar as bandas B11 e B12
// };

// Caculate Sentinel 2 TOA NDVI, basi and TC
  var addMNDWI2= function(image){
  var mndwi2 =image.normalizedDifference(['B3','B12']).rename('S2_TOA_MNDWI2');
  return image.addBands(mndwi2); //pode se usar as bandas B11 e B12
};

var bsiS2=function(image){
  var bsi=image.select('B12').add(image.select('B4'))
        .subtract(image.select('B8A')).subtract(image.select('B2'))
        .divide(image.select('B12').add(image.select('B4'))
        .add(image.select('B8A')).add(image.select('B2')))
        .rename('S2_TOA_bsi');
        return image.addBands(bsi);
};
var wetS2 = function(image){
  var wet= image.expression(
        '10000*(((BLUE * 0.0315) + (GREEN * 0.2021) + (RED * 0.3102) + (NIR * 0.1594) + (SWIR1 * -0.6806) + (SWIR2 * -0.6109)))', {
          'SWIR2': image.select('B12'),
          'SWIR1': image.select('B11'),
          'NIR': image.select('B8A'),
          'RED': image.select('B4'),
          'GREEN': image.select('B3'),
          'BLUE': image.select('B2')
      }).rename('S2_TOA_wetness');    
      return image.addBands(wet);
};
var brightS2 = function(image){
  var bright= image.expression(
        '10000*((BLUE * 0.2043) + (GREEN * 0.4158) + (RED * 0.5524) + (NIR * 0.5741) + (SWIR1 * 0.3124) + (SWIR2 * 0.2303))', {
          'SWIR2': image.select('B12'),
          'SWIR1': image.select('B11'),
          'NIR': image.select('B8A'),
          'RED': image.select('B4'),
          'GREEN': image.select('B3'),
          'BLUE': image.select('B2')
      }).rename('S2_TOA_brightness');    
      return image.addBands(bright);
};
var greenS2 = function(image){
  var green= image.expression(
        '10000*((BLUE * -0.1603) + (GREEN * -0.2819) + (RED * -0.4934) + (NIR * 0.7940) + (SWIR1 * -0.0002) + (SWIR2 * -0.1446))', {
          'SWIR2': image.select('B12'),
          'SWIR1': image.select('B11'),
          'NIR': image.select('B8A'),
          'RED': image.select('B4'),
          'GREEN': image.select('B3'),
          'BLUE': image.select('B2')
      }).rename('S2_TOA_greeness');    
      return image.addBands(green);
};

// Load Sentinel-2 TOA reflectance data.
  // var collectionS_ndbi = ee.ImageCollection('COPERNICUS/S2_HARMONIZED')
  //   .filterDate(start, end)
  //   .filter(ee.Filter.calendarRange(startmonth,endmonth,'month'))
  //   .filter(ee.Filter.lt('CLOUDY_PIXEL_PERCENTAGE', 20))
  //   .map(maskS2clouds)
  //   .map(addNDBI)
  //   .map(bsiS2)
  //   .select('S2_TOA_NDBI');
  var collectionS_mndwi2 = ee.ImageCollection('COPERNICUS/S2_HARMONIZED')
    .filterDate(start, end)
    .filter(ee.Filter.calendarRange(startmonth,endmonth,'month'))
    .filter(ee.Filter.lt('CLOUDY_PIXEL_PERCENTAGE', 20))
    .map(maskS2clouds)
    .map(addMNDWI2)
    .map(bsiS2)
    .select('S2_TOA_MNDWI2');
  
  var collectionS_ndvi = ee.ImageCollection('COPERNICUS/S2_HARMONIZED')
    .filterDate(start, end)
    .filter(ee.Filter.calendarRange(startmonth,endmonth,'month'))
    .filter(ee.Filter.lt('CLOUDY_PIXEL_PERCENTAGE', 20))
    .map(maskS2clouds)
    .map(addNDVI)
    .map(bsiS2)
    .select('S2_TOA_NDVI');
  var collectionS_bsi = ee.ImageCollection('COPERNICUS/S2_HARMONIZED')
    .filterDate(start, end)
    .filter(ee.Filter.calendarRange(startmonth,endmonth,'month'))
    .filter(ee.Filter.lt('CLOUDY_PIXEL_PERCENTAGE', 20))
    .map(maskS2clouds)
    .map(addNDVI)
    .map(bsiS2)
    .select('S2_TOA_bsi');      
  var collectionS_wet = ee.ImageCollection('COPERNICUS/S2_HARMONIZED')
    .filterDate(start, end)
    .filter(ee.Filter.calendarRange(startmonth,endmonth,'month'))
    .filter(ee.Filter.lt('CLOUDY_PIXEL_PERCENTAGE', 20))
    .map(maskS2clouds)
    .map(wetS2)
    .select('S2_TOA_wetness');   
  var collectionS_bright = ee.ImageCollection('COPERNICUS/S2_HARMONIZED')
    .filterDate(start, end)
    .filter(ee.Filter.calendarRange(startmonth,endmonth,'month'))
    .filter(ee.Filter.lt('CLOUDY_PIXEL_PERCENTAGE', 20))
    .map(maskS2clouds)
    .map(brightS2)
    .select('S2_TOA_brightness');        
  var collectionS_green = ee.ImageCollection('COPERNICUS/S2_HARMONIZED')
    .filterDate(start, end)
    .filter(ee.Filter.calendarRange(startmonth,endmonth,'month'))
    .filter(ee.Filter.lt('CLOUDY_PIXEL_PERCENTAGE', 20))
    .map(maskS2clouds)
    .map(greenS2)
    .select('S2_TOA_greeness');  

//Merge all the collections (Landsat 5, 7, 8 e 9 - alinhado ao LandTrendrCustom.js)
  // var collection_ndbi = collectionL8_ndbi.merge(collectionL5_ndbi)
  //                     .merge(collectionL7_ndbi).merge(collectionS_ndbi);                       
  // var collection_mndwi2 = collectionL9_mndwi2.merge(collectionL8_mndwi2).merge(collectionL5_mndwi2)
  //                     .merge(collectionL7_mndwi2).merge(collectionS_mndwi2); 
  var collection_mndwi2 = collectionL9_mndwi2.merge(collectionL8_mndwi2).merge(collectionL5_mndwi2)
                       .merge(collectionL7_mndwi2); 
  // var collection_ndvi = collectionL9_ndvi.merge(collectionL8_ndvi).merge(collectionL5_ndvi)
  //                     .merge(collectionL7_ndvi).merge(collectionS_ndvi);  
  var collection_ndvi = collectionL9_ndvi.merge(collectionL8_ndvi).merge(collectionL5_ndvi)
                       .merge(collectionL7_ndvi);  
  var collection_bsi = collectionL9_bsi.merge(collectionL8_bsi).merge(collectionL5_bsi)
                       .merge(collectionL7_bsi).merge(collectionS_bsi);
  var collection_wet = collectionL9_wet.merge(collectionL8_wet).merge(collectionL5_wet).merge(collectionL4_wet)
                       .merge(collectionL7_wet).merge(collectionS_wet);                       
  var collection_bright = collectionL9_bright.merge(collectionL8_bright).merge(collectionL5_bright).merge(collectionL4_bright)
                       .merge(collectionL7_bright).merge(collectionS_bright);                     
  var collection_green = collectionL9_green.merge(collectionL8_green).merge(collectionL5_green).merge(collectionL4_green)
                       .merge(collectionL7_green).merge(collectionS_green);                     

////Filter Landsat collection for the specified area (com escala radiométrica Collection 2 e Landsat 9)
  var collection9 = ee.ImageCollection('LANDSAT/LC09/C02/T1_L2')
    .filterDate(start, end)
    .filterBounds(locat)
    .map(applyScaleFactorsLandsat)
    .select(['SR_B2','SR_B3','SR_B4','SR_B5', 'SR_B6','SR_B7'],
    ['blue','green','red','NIR','SWIR1','SWIR2']);
  var collection8 = ee.ImageCollection('LANDSAT/LC08/C02/T1_L2')
    .filterDate(start, end)
    .filterBounds(locat)
    .map(applyScaleFactorsLandsat)
    .select(['SR_B2','SR_B3','SR_B4','SR_B5', 'SR_B6','SR_B7'],
    ['blue','green','red','NIR','SWIR1','SWIR2']);
  var collection7 = ee.ImageCollection('LANDSAT/LE07/C02/T1_L2')
    .filterDate(start, end)
    .filterBounds(locat)
    .map(applyScaleFactorsLandsat)
    .select(['SR_B1','SR_B2','SR_B3','SR_B4','SR_B5','SR_B7'],
    ['blue','green','red','NIR','SWIR1','SWIR2']);
  var collection5 = ee.ImageCollection('LANDSAT/LT05/C02/T1_L2')
    .filterDate(start, end)
    .filterBounds(locat)
    .map(applyScaleFactorsLandsat)
    .select(['SR_B1','SR_B2','SR_B3','SR_B4','SR_B5','SR_B7'],
    ['blue','green','red','NIR','SWIR1','SWIR2']);
  var collection4 = ee.ImageCollection('LANDSAT/LT04/C02/T1_L2')
    .filterDate(start, end)
    .filterBounds(locat)
    .map(applyScaleFactorsLandsat)
    .select(['SR_B1','SR_B2','SR_B3','SR_B4','SR_B5','SR_B7'],
    ['blue','green','red','NIR','SWIR1','SWIR2']);
//Merge all the collections
  var collection=collection9.merge(collection8).merge(collection7).merge(collection5).merge(collection4)
    .sort('CLOUD_COVER', true);
  
 //Get rain season imagery (rain) and dry season imgery (dry) collection
  var collection_rain=collection.filterDate(start1,end1).sort('CLOUD_COVER', true);
  var collection_dry=collection.filterDate(start2,end2).sort('CLOUD_COVER', true);
    
//Get the imagery list
  var imagery_list =collection.toList(collection.size());
  print('Imagery List',imagery_list); 
  var imagery_list_rain =collection_rain.toList(collection_rain.size());
  print('Rain season imagery List',imagery_list_rain);
  var imagery_list_dry =collection_dry.toList(collection_dry.size());
  print('Dry season imagery List',imagery_list_dry);

//get the *the clouded imagery from the list, 'cloudness' was defined at the beginning
  var image0_rain =ee.Image(imagery_list_rain.get(cloudness));
  // [CORRIGIDO] Bloco legado removido: name0_rain.getInfo(1) passava o número 1 como callback,
  // gerando '[object Promise]' no rótulo e 'Error: b.callback is not a function' no console.
  // Além disso, id0_rain e id0_dry pertenciam a collection_rain/collection_dry e não às imagens
  // realmente exibidas em map1/map2 (collection1/collection2). Os rótulos corretos agora são
  // obtidos diretamente de collection1.first() e collection2.first() via .evaluate().
  
  var image0_dry =ee.Image(imagery_list_dry.get(cloudness));
    
//Take the least clouded 5 imagery and sort them based on the observation time    
  var image5_rain = collection_rain.limit(2).sort('SENSING_TIME',true);
  var image5_dry = collection_dry.limit(2).sort('SENSING_TIME',true);

//Set the band combination and color scheme (reflectância escalada em [0, 1])
  var vis2={bands: ["SWIR2", "NIR", "red"], min:0, max: 0.5};
  var imageclear0_rain = ee.Image(image0_rain).visualize(vis2);
  var imageclear0_dry = ee.Image(image0_dry).visualize(vis2);

//Add the intial points
  Map.addLayer(locat, {color: 'FF0000'},'Initial location');

// Create the main map and set the NDVI layer.
  var mapPanel = ui.Panel();
  mapPanel.style().set('width', panelsize);

// Create an intro panel with labels.
  var intro = ui.Panel([
  ui.Label({
    value: 'NDVI/NDBI/MNDWI2/BSI/TC Time Series Inspector',
    style: {fontSize: '20px', fontWeight: 'bold'}
  }),
  ui.Label('Click a location to see NDVI/MNDWI2 time series from Landsat C2 SR (L5/L7/L8/L9, 1984-2024)')
]);
  mapPanel.add(intro);

// Create panels to hold lon/lat values.
  var lon = ui.Label();
  var lat = ui.Label();
  mapPanel.add(ui.Panel([lon, lat], ui.Panel.Layout.flow('horizontal')));

// function to create map 2-4
  var map1 = new ui.Map();
  var map2 = new ui.Map();

//criando a paleta (reflectância escalada em [0, 1])
var Vis1 = {bands: ['red', 'green', 'blue'], gamma:1, max: 0.3, min: 0.0, opacity: 1};
var Vis2 = {bands: ['red', 'green', 'blue'], gamma:1, max: 0.3, min: 0.0, opacity: 1};


// criando a coleção para cada período (estiagem 1985 vs. estiagem 2010):
var collection1=collection.filterDate('1985-05-20','1985-09-20').sort('CLOUD_COVER', true);
var collection2=collection.filterDate('2010-05-20','2010-09-20').sort('CLOUD_COVER', true);
//var leastCloudyImage1 = collection1.sort('CLOUDY_PIXEL_PERCENTAGE').first();
//var leastCloudyImage2 = collection2.sort('CLOUDY_PIXEL_PERCENTAGE').first();

//adicionando as duas outras imagens
// map1.addLayer(collection1.first(), Vis1, 'Período 2');
// map2.addLayer(collection2.first(), Vis2, 'Período 3');

// paleta do mndwi2
// azul - água, branco - úmido, vermelho - seco
var mndwi2Vis = {min: -1, max: 1, palette: ['red', 'white', 'blue']};
// var mndwi2Vis = {min: -1, max: 1, gamma: 1};

// Calculando o MNDWI2 para as imagens a serem exibidas (já com escala radiométrica Collection 2 aplicada)
var imgPeriodo1 = ee.Image(collection1.first());
var imgPeriodo2 = ee.Image(collection2.first());

var imagemPeriodo2 = imgPeriodo1.normalizedDifference(['green', 'SWIR2']).rename('MNDWI2');
print('IMAGEM DO PRIMEIRO PERÍODO', imgPeriodo1);
var imagemPeriodo3 = imgPeriodo2.normalizedDifference(['green', 'SWIR2']).rename('MNDWI2');
print('IMAGEM DO SEGUNDO PERÍODO', imgPeriodo2);
// Adicionando as camadas MNDWI2 aos mapas (ALTERADO)
map1.addLayer(imagemPeriodo2, mndwi2Vis, 'MNDWI2 Estiagem 1985');
map2.addLayer(imagemPeriodo3, mndwi2Vis, 'MNDWI2 Estiagem 2010');

// Rótulos com o ID real das imagens exibidas em map1 e map2 (adicionados uma única vez via evaluate)
var labelMap1 = ui.Label('Carregando...', {position: 'bottom-center'});
map1.add(labelMap1);
imgPeriodo1.id().evaluate(function(id, error) {
  labelMap1.setValue(error || !id ? 'Sem imagem' : String(id).replace(/^([0-9]+_)+/, ''));
});

var labelMap2 = ui.Label('Carregando...', {position: 'bottom-center'});
map2.add(labelMap2);
imgPeriodo2.id().evaluate(function(id, error) {
  labelMap2.setValue(error || !id ? 'Sem imagem' : String(id).replace(/^([0-9]+_)+/, ''));
});

//// Chart setup
// Generates a new time series chart of NDVI for the given coordinates.
  var generateChart=function (coords) {
// Update the lon/lat panel with values from the click event.
  lon.setValue('lon: ' + coords.lon.toFixed(2));
  lat.setValue('lat: ' + coords.lat.toFixed(2));
// Add a dot for the point clicked on.
  var point = ee.Geometry.Point(coords.lon, coords.lat);
  print(point.coordinates());
//the color https://en.wikipedia.org/wiki/Web_colors
//https://developers.google.com/earth-engine/tutorial_api_02
  var dot = ui.Map.Layer(point, {color: 'FF0000'}, 'clicked location');
// Add the dot as the second layer, so it shows up on top of the composite.
//set the number to 15 indicates there are 15 layers except the "clicked location"
  Map.layers().set(15, dot);
    
// // Make a chart from the ndbi time series.
//   var ndbiChart = ui.Chart.image.series(collection_ndbi, point, ee.Reducer.mean(), kernalsize);
// // Customize the chart.
//   ndbiChart.setOptions({
//     title: 'NDBI: time series',
//     vAxis: {title: 'NDBI',ticks:[-0.1,0,0.2,0.4,0.6,0.8,1]},
//     hAxis: {title: 'Date', format: 'MM-yy', gridlines: {count: 7}},
//     series: {
//       0: {
//         color: 'blue',
//         lineWidth: 0,
//         pointsVisible: true,
//         pointSize: 2,
//       },
//       1: {
//         color: 'red',
//         lineWidth: 0,
//         pointsVisible: true,
//         pointSize: 2,
//       },
//       2: {
//         color: 'green',
//         lineWidth: 0,
//         pointsVisible: true,
//         pointSize: 2,
//       },
//     },
//     legend: {position: 'right'},
//   });

// Make a chart from the mndwi2 time series (faixa física completa [-1, 1] após correção radiométrica).
  var mndwi2Chart = ui.Chart.image.series(collection_mndwi2, point, ee.Reducer.mean(), kernalsize);
// Customize the chart.
  mndwi2Chart.setOptions({
    title: 'MNDWI2: time series (L5/L7/L8/L9 C2 SR)',
    vAxis: {title: 'MNDWI2', ticks: [-1, -0.5, 0, 0.5, 1]},
    hAxis: {title: 'Date', format: 'MM-yy', gridlines: {count: 7}},
    series: {
      0: {
        color: 'blue',
        lineWidth: 0,
        pointsVisible: true,
        pointSize: 2,
      },
      1: {
        color: 'red',
        lineWidth: 0,
        pointsVisible: true,
        pointSize: 2,
      },
      2: {
        color: 'green',
        lineWidth: 0,
        pointsVisible: true,
        pointSize: 2,
      },
    },
    legend: {position: 'right'},
  });

// Make a chart from the ndvi time series.
  var ndviChart = ui.Chart.image.series(collection_ndvi, point, ee.Reducer.mean(), kernalsize);
// Customize the chart.
  ndviChart.setOptions({
    title: 'NDVI: time series (L5/L7/L8/L9 C2 SR)',
    vAxis: {title: 'NDVI',ticks:[-0.1,0,0.2,0.4,0.6,0.8,1]},
    hAxis: {title: 'Date', format: 'MM-yy', gridlines: {count: 7}},
    series: {
      0: {
        color: 'blue',
        lineWidth: 0,
        pointsVisible: true,
        pointSize: 2,
      },
      1: {
        color: 'red',
        lineWidth: 0,
        pointsVisible: true,
        pointSize: 2,
      },
      2: {
        color: 'green',
        lineWidth: 0,
        pointsVisible: true,
        pointSize: 2,
      },
    },
    legend: {position: 'right'},
  });
// Make a chart from the bsi time series.
var bsiChart = ui.Chart.image.series(collection_bsi, point, ee.Reducer.mean(), kernalsize);
// Customize the chart.
  bsiChart.setOptions({
    title: 'BSI: time series',
    vAxis: {title: 'BSI',ticks:[-0.8,-0.6,-0.4,-0.2,0,0.2,0.4,0.6,0.8]},
    hAxis: {title: 'Date', format: 'MM-yy', gridlines: {count: 7}},
    series: {
      0: {
        color: 'blue',
        lineWidth: 0,
        pointsVisible: true,
        pointSize: 2,
      },
      1: {
        color: 'red',
        lineWidth: 0,
        pointsVisible: true,
        pointSize: 2,
      },
      2: {
        color: 'green',
        lineWidth: 0,
        pointsVisible: true,
        pointSize: 2,
      },
      3: {
        color: 'orange',
        lineWidth: 0,
        pointsVisible: true,
        pointSize: 2,
      },
    },
    legend: {position: 'right'},
  });
// Make a chart from the wetness time series.
  var wetChart = ui.Chart.image.series(collection_wet, point, ee.Reducer.mean(), kernalsize);
// Customize the chart.
  wetChart.setOptions({
    title: 'Wetness: time series',
    vAxis: {title: 'Wetness',ticks:[-5000,-4000,-3000,-2000,-1000,0]},
    hAxis: {title: 'Date', format: 'MM-yy', gridlines: {count: 7}},
    series: {
      0: {
        color: 'blue',
        lineWidth: 0,
        pointsVisible: true,
        pointSize: 2,
      },
      1: {
        color: 'red',
        lineWidth: 0,
        pointsVisible: true,
        pointSize: 2,
      },
      2: {
        color: 'green',
        lineWidth: 0,
        pointsVisible: true,
        pointSize: 2,
      },
      3: {
        color: 'orange',
        lineWidth: 0,
        pointsVisible: true,
        pointSize: 2,
      },
    },
    legend: {position: 'right'},
  });  
// Make a chart from the brightness time series.
  var brightChart = ui.Chart.image.series(collection_bright, point, ee.Reducer.mean(), kernalsize);
// Customize the chart.
  brightChart.setOptions({
    title: 'Brightness: time series',
    vAxis: {title: 'Brightness',ticks:[1000,2000,3000,4000,5000,6000]},
    hAxis: {title: 'Date', format: 'MM-yy', gridlines: {count: 7}},
    series: {
      0: {
        color: 'blue',
        lineWidth: 0,
        pointsVisible: true,
        pointSize: 2,
      },
      1: {
        color: 'red',
        lineWidth: 0,
        pointsVisible: true,
        pointSize: 2,
      },
      2: {
        color: 'green',
        lineWidth: 0,
        pointsVisible: true,
        pointSize: 2,
      },
      3: {
        color: 'orange',
        lineWidth: 0,
        pointsVisible: true,
        pointSize: 2,
      },
    },
    legend: {position: 'right'},
  });
  // Make a chart from the greenness time series.
  var greenChart = ui.Chart.image.series(collection_green, point, ee.Reducer.mean(), kernalsize);
  // Customize the chart.
  greenChart.setOptions({
    title: 'Greenness: time series',
    vAxis: {title: 'Greenness',ticks:[0,500,1000,1500,2000,2500]},
    hAxis: {title: 'Date', format: 'MM-yy', gridlines: {count: 7}},
    series: {
      0: {
        color: 'blue',
        lineWidth: 0,
        pointsVisible: true,
        pointSize: 2,
      },
      1: {
        color: 'red',
        lineWidth: 0,
        pointsVisible: true,
        pointSize: 2,
      },
      2: {
        color: 'green',
        lineWidth: 0,
        pointsVisible: true,
        pointSize: 2,
      },
      3: {
        color: 'orange',
        lineWidth: 0,
        pointsVisible: true,
        pointSize: 2,
      },
    },
    legend: {position: 'right'},
  });// Add the chart at a fixed position, so that new charts overwrite older ones.
// Add the chart at a fixed position, so that new charts overwrite older ones.
    mapPanel.widgets().set(2, ndviChart);
    // mapPanel.widgets().set(3, ndbiChart);
    mapPanel.widgets().set(3, mndwi2Chart);
    // mapPanel.widgets().set(4, bsiChart);
    // mapPanel.widgets().set(5, wetChart);
    // mapPanel.widgets().set(6, brightChart);
    // mapPanel.widgets().set(7, greenChart);
    
    map1.setCenter(coords.lon, coords.lat, 14);
    //map1.addLayer(collection_rain, vis2, 'collection_rain');
    map1.layers().set(1, ui.Map.Layer(point, {color: 'FF0000'}, 'point'));
  
    map2.setCenter(coords.lon, coords.lat, 14);
    //map2.addLayer(image0_dry, vis2, 'image0_dry');
    map2.layers().set(1, ui.Map.Layer(point, {color: 'FF0000'}, 'point'));
};

// Register a callback on the default map to be invoked when the map is clicked.
  Map.onClick(generateChart);
// Configure the map.
  Map.style().set('cursor', 'crosshair');
// Initialize with a test point.
  var initialPoint = locat;
  Map.centerObject(initialPoint, 6);

// Insert the map
  ui.root.insert(1, mapPanel);
  generateChart({
  lon: initialPoint.coordinates().get(0).getInfo(),
  lat: initialPoint.coordinates().get(1).getInfo()
});
  function initMap(map) {
}
// Initialize
  initMap(Map);
  function createMap(title) {
  var map = ui.Map();
  ui.Label(title, {position:'bottom-center'});
  map.add(title);
  return map;
}
  function getMapSize() {
  var scale = Map.getScale();
  var bounds = ee.Geometry(Map.getBounds(true)).coordinates().get(0).getInfo();
  var ll = bounds[0];
  var ur = bounds[2];
  var width = (ur[0] - ll[0]) / scale;
  var height = (ur[1] - ll[1]) / scale;
  return { w: Math.floor(width), h: Math.floor(height) };
}
  var maps = [map1, map2];
  var height = getMapSize().h;

// Create a panel with vertical flow layout.
  var panel = ui.Panel({
  layout: ui.Panel.Layout.flow('horizontal'),
  style: {width: '100vw', height: height + '300px'}
});
  var linker = ui.Map.Linker(maps);
  print(linker);
  maps.map(function(map) { 
  initMap(map)
  Map.setOptions('HYBRID')
  panel.add(map)
})
  //ui.root.insert(1, maps[2]);
  ui.root.insert(1, maps[1]);
  ui.root.insert(1, maps[0]);
  var linker = ui.Map.Linker(maps);
  Map.centerObject(locat,14);

// Botão para adicionar o ponto
var addButton = ui.Button('Adicionar Ponto', function() {
  var idValue = idInput.getValue();
  if (idValue) {
    drawingTools.setShape('point'); // Definir a forma como ponto
    drawingTools.start(); // Iniciar o desenho
  } else {
    print('Por favor, insira um ID.');
  }
});
panel.add(addButton);


// var sampV_teste1 = nao_mudou.merge(mudou); //adicionar os pontos aleatorios
// Map.addLayer(sampV_teste1, {color: 'blue'}, 'Pontos validados', false);
// print(sampV_teste1)

// var sampV_teste1 = nao_mudou_siac.merge(mudou_siac); //adicionar os pontos aleatorios
// Map.addLayer(sampV_teste1, {color: 'blue'}, 'Pontos validados', false);
// print(sampV_teste1)


// //exportando os pontos de validação para os assets
// Export.table.toAsset({
//   collection: sampV_teste1,
//   description:'ExportValidationSamples',
//   assetId: 'others_filtered',//asset's name
// });


// //exportando os pontos de validação para o drive
// Export.table.toDrive({
//   collection: sampV_teste1,
//   folder: 'Projeto de SR (Trabalho)',
//   description: 'Pontos_validacao_siac_shp',
//   fileFormat: 'SHP'
// });

// // Define duas classes diferentes (substitua por suas classes reais)
// var classe1 = tst4.filter(ee.Filter.eq('classifica', 1));
// var classe2 = tst4.filter(ee.Filter.eq('classifica', 2));

// // Adiciona as camadas no mapa com cores diferentes
// Map.addLayer(classe1, {color: 'blue'}, 'Não Mudou');
// Map.addLayer(classe2, {color: 'green'}, 'Mudou');
