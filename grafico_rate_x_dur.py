import numpy as np
import matplotlib.pyplot as plt
from osgeo import gdal
from qgis.core import QgsProject

# 1. Obter a camada pelo nome no QGIS
NOME_CAMADA = "mosaico_pantanal"  # <-- coloque o nome exato da camada no painel Camadas
layer = QgsProject.instance().mapLayersByName(NOME_CAMADA)[0]

path = layer.dataProvider().dataSourceUri()
ds = gdal.Open(path)

# 2. Ler as bandas (Ajuste se necessário: Padrão LT é 3=DUR, 5=RATE)
banda_dur = 3
banda_rate = 5

print("Lendo os dados do raster... Isso pode levar alguns segundos.")
dur_array = ds.GetRasterBand(banda_dur).ReadAsArray()
rate_array = ds.GetRasterBand(banda_rate).ReadAsArray()

print(f"Lidos {dur_array.size} pixels. Filtrando valores válidos (otimizado)...")

# 3. Filtrar usando máscara booleana diretamente no array (sem flatten prévio para poupar RAM)
mascara = (dur_array > 0) & (rate_array != 0) & (rate_array > -9999)

dur_valido = dur_array[mascara]
rate_valido = np.abs(rate_array[mascara])

# 4. LIMPEZA DE MEMÓRIA CRÍTICA: Apagar os arrays originais gigantes da RAM
del dur_array, rate_array, mascara

print(f"Total de pixels processados: {len(dur_valido)}")
print("Agrupando dados via NumPy (baixo consumo de RAM)...")

# 5. Agrupamento em Grade 2D (Histograma 2D do Numpy)
# DUR: Eixo X terá bins exatos de 1 em 1 ano
dur_min, dur_max = int(dur_valido.min()), int(dur_valido.max())
bins_dur = np.arange(dur_min - 0.5, dur_max + 1.5, 1)

# RATE: Eixo Y terá 100 divisões.
# Usamos o percentil 99.5% para descartar ruídos extremos que espremem o gráfico
rate_min = rate_valido.min()
rate_max = np.percentile(rate_valido, 99.5)
bins_rate = np.linspace(rate_min, rate_max, 100)

# O milagre computacional ocorre aqui: agrupa 86 milhões em milissegundos
H, xedges, yedges = np.histogram2d(dur_valido, rate_valido, bins=[bins_dur, bins_rate])

# 6. Extrair coordenadas centrais das "bolhas" que possuem área > 0
xcenters = (xedges[:-1] + xedges[1:]) / 2
ycenters = (yedges[:-1] + yedges[1:]) / 2
X, Y = np.meshgrid(xcenters, ycenters, indexing='ij')

mask_H = H > 0
dur_plot = X[mask_H]
rate_plot = Y[mask_H]
counts = H[mask_H]

# 7. Converter contagem de pixels para Área em km2
area_km2 = counts * 0.0009

print("Gerando o gráfico de bolhas...")

# 8. Plotar o Gráfico
plt.style.use('default')
fig, ax = plt.subplots(figsize=(10, 6), dpi=100)

# O tamanho da bolha (s) representa a Área. Ajuste o fator * 1.5 se precisar aumentar/diminuir.
scatter = ax.scatter(dur_plot, rate_plot,
                     s=area_km2 * 1.5,
                     c=dur_plot,
                     cmap='viridis_r', alpha=0.6, edgecolors='white', linewidth=0.3)

# Textos e Rótulos
ax.set_xlabel('Duração do Segmento de Mudança (Anos)', fontsize=12)
ax.set_ylabel('Taxa de Mudança Absoluta (Magnitude / Ano)', fontsize=12)
ax.set_title('Dinâmica de Perda Hídrica: Gradual vs. Abrupta (1984-2024)', fontsize=14, pad=15)
ax.grid(True, linestyle='--', alpha=0.5)

# Anotações visuais (somente as posições X e Y foram ajustadas)
ax.text(0.10, 0.95, 'Mudanças Abruptas\n(Curta Duração, Alta Taxa)',
        transform=ax.transAxes, fontsize=11, color='darkred',
        verticalalignment='top',
        bbox=dict(facecolor='white', edgecolor='darkred', boxstyle='round,pad=0.5', alpha=0.8))

ax.text(0.62, 0.46, 'Mudanças Graduais\n(Longa Duração, Baixa Taxa)',
        transform=ax.transAxes, fontsize=11, color='darkblue',
        bbox=dict(facecolor='white', edgecolor='darkblue', boxstyle='round,pad=0.5', alpha=0.8))

# Legenda de cor/Área
cbar = plt.colorbar(scatter)
cbar.set_label('Duração (Anos)')

# Ajuste automático das margens e visualização
plt.tight_layout()
plt.show()
print("Processo concluído!")