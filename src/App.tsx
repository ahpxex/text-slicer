import { useState, useEffect, useRef, useCallback, useMemo } from 'react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Slider } from '@/components/ui/slider'
import { Label } from '@/components/ui/label'
import { Card } from '@/components/ui/card'
import { ScrollArea } from '@/components/ui/scroll-area'

interface CanvasSize {
  width: number
  height: number
  label: string
}

interface StylePreset {
  name: string
  textColor: string
  bgColor: string
  fontSize: number
  preview: { bg: string; text: string }
}

const CANVAS_SIZES: CanvasSize[] = [
  { width: 1080, height: 1080, label: 'Instagram Square' },
  { width: 1080, height: 1350, label: 'Instagram Portrait' },
  { width: 1200, height: 675, label: 'Twitter Post' },
  { width: 1200, height: 630, label: 'Facebook Post' },
  { width: 1080, height: 1920, label: 'Instagram Story' },
]

const STYLE_PRESETS: StylePreset[] = [
  { name: 'Classic', textColor: '#000000', bgColor: '#ffffff', fontSize: 48, preview: { bg: '#ffffff', text: '#000000' } },
  { name: 'Dark', textColor: '#ffffff', bgColor: '#1a1a1a', fontSize: 48, preview: { bg: '#1a1a1a', text: '#ffffff' } },
  { name: 'Ocean', textColor: '#ffffff', bgColor: '#0077b6', fontSize: 48, preview: { bg: '#0077b6', text: '#ffffff' } },
  { name: 'Forest', textColor: '#ffffff', bgColor: '#2d6a4f', fontSize: 48, preview: { bg: '#2d6a4f', text: '#ffffff' } },
  { name: 'Sunset', textColor: '#ffffff', bgColor: '#e85d04', fontSize: 48, preview: { bg: '#e85d04', text: '#ffffff' } },
  { name: 'Lavender', textColor: '#4a4a4a', bgColor: '#e6e6fa', fontSize: 48, preview: { bg: '#e6e6fa', text: '#4a4a4a' } },
  { name: 'Coral', textColor: '#ffffff', bgColor: '#ff6b6b', fontSize: 48, preview: { bg: '#ff6b6b', text: '#ffffff' } },
  { name: 'Midnight', textColor: '#e0e0e0', bgColor: '#2c3e50', fontSize: 48, preview: { bg: '#2c3e50', text: '#e0e0e0' } },
  { name: 'Cream', textColor: '#5c4033', bgColor: '#fdf5e6', fontSize: 48, preview: { bg: '#fdf5e6', text: '#5c4033' } },
  { name: 'Mint', textColor: '#1a1a1a', bgColor: '#98d8c8', fontSize: 48, preview: { bg: '#98d8c8', text: '#1a1a1a' } },
]

function App() {
  const [text, setText] = useState('Enter your long text here. It will automatically be split into multiple cards based on how much content fits on each canvas. Try typing a longer paragraph to see how it works!')
  const [selectedSize, setSelectedSize] = useState(0)
  const [selectedPreset, setSelectedPreset] = useState(0)
  const [fontSize, setFontSize] = useState(48)
  const [lineHeight, setLineHeight] = useState(1.4)
  const [textColor, setTextColor] = useState('#000000')
  const [bgColor, setBgColor] = useState('#ffffff')
  const [textAlign, setTextAlign] = useState<'left' | 'center' | 'right'>('center')
  const [padding, setPadding] = useState(60)

  const canvasRefs = useRef<Map<number, HTMLCanvasElement>>(new Map())
  const measureCanvasRef = useRef<HTMLCanvasElement | null>(null)

  const size = CANVAS_SIZES[selectedSize]
  const maxWidth = size.width - (padding * 2)
  const maxHeight = size.height - (padding * 2)
  const lineHeightPx = fontSize * lineHeight
  const maxLinesPerPage = Math.floor(maxHeight / lineHeightPx)

  const applyPreset = (index: number) => {
    const preset = STYLE_PRESETS[index]
    setSelectedPreset(index)
    setTextColor(preset.textColor)
    setBgColor(preset.bgColor)
    setFontSize(preset.fontSize)
  }

  const wrapTextToLines = useCallback((
    ctx: CanvasRenderingContext2D,
    text: string,
    maxWidth: number
  ): string[] => {
    ctx.font = `${fontSize}px -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif`

    const paragraphs = text.split('\n')
    const lines: string[] = []

    paragraphs.forEach(paragraph => {
      if (paragraph === '') {
        lines.push('')
        return
      }

      const words = paragraph.split(' ')
      let currentLine = ''

      words.forEach(word => {
        if (!word) return

        const testLine = currentLine ? `${currentLine} ${word}` : word
        const metrics = ctx.measureText(testLine)

        if (metrics.width > maxWidth && currentLine) {
          lines.push(currentLine)
          currentLine = word
        } else {
          currentLine = testLine
        }
      })

      if (currentLine) {
        lines.push(currentLine)
      }
    })

    return lines
  }, [fontSize])

  const pages = useMemo(() => {
    if (!measureCanvasRef.current) return [[]]

    const ctx = measureCanvasRef.current.getContext('2d')
    if (!ctx) return [[]]

    const allLines = wrapTextToLines(ctx, text, maxWidth)
    const pagesList: string[][] = []

    for (let i = 0; i < allLines.length; i += maxLinesPerPage) {
      pagesList.push(allLines.slice(i, i + maxLinesPerPage))
    }

    return pagesList.length > 0 ? pagesList : [[]]
  }, [text, maxWidth, maxLinesPerPage, wrapTextToLines])

  const renderCanvas = useCallback((pageIndex: number, lines: string[]) => {
    const canvas = canvasRefs.current.get(pageIndex)
    if (!canvas) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    canvas.width = size.width
    canvas.height = size.height

    ctx.fillStyle = bgColor
    ctx.fillRect(0, 0, canvas.width, canvas.height)

    ctx.fillStyle = textColor
    ctx.font = `${fontSize}px -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif`
    ctx.textAlign = textAlign
    ctx.textBaseline = 'top'

    const totalHeight = lines.length * lineHeightPx
    let y = (canvas.height - totalHeight) / 2

    let x: number
    if (textAlign === 'center') {
      x = canvas.width / 2
    } else if (textAlign === 'right') {
      x = canvas.width - padding
    } else {
      x = padding
    }

    lines.forEach(line => {
      ctx.fillText(line, x, y)
      y += lineHeightPx
    })
  }, [size, fontSize, lineHeightPx, textColor, bgColor, textAlign, padding])

  useEffect(() => {
    pages.forEach((pageLines, index) => {
      renderCanvas(index, pageLines)
    })
  }, [pages, renderCanvas])

  const downloadAll = () => {
    pages.forEach((_, index) => {
      const canvas = canvasRefs.current.get(index)
      if (!canvas) return

      const link = document.createElement('a')
      link.download = `text-slicer-${index + 1}-${Date.now()}.png`
      link.href = canvas.toDataURL('image/png')
      link.click()
    })
  }

  const downloadSingle = (index: number) => {
    const canvas = canvasRefs.current.get(index)
    if (!canvas) return

    const link = document.createElement('a')
    link.download = `text-slicer-${index + 1}-${Date.now()}.png`
    link.href = canvas.toDataURL('image/png')
    link.click()
  }

  return (
    <div className="h-screen w-screen overflow-hidden flex flex-col bg-background">
      <canvas ref={measureCanvasRef} className="hidden" />

      <header className="flex-shrink-0 border-b px-6 py-3">
        <h1 className="text-lg font-semibold">Text Slicer</h1>
        <p className="text-xs text-muted-foreground">Create text graphics for social media</p>
      </header>

      <div className="flex-1 flex min-h-0">
        {/* Left Panel - Controls */}
        <div className="w-80 flex-shrink-0 border-r flex flex-col min-h-0">
          <div className="flex-1 overflow-y-auto">
            <div className="p-4 space-y-4">
              <div className="space-y-2">
                <Label>Your Text</Label>
                <Textarea
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder="Enter your text here..."
                  className="min-h-32 resize-none text-sm"
                />
                <p className="text-xs text-muted-foreground">
                  {pages.length} card{pages.length !== 1 ? 's' : ''} will be generated
                </p>
              </div>

              <div className="space-y-2">
                <Label className="text-xs">Style Presets</Label>
                <div className="grid grid-cols-5 gap-1.5">
                  {STYLE_PRESETS.map((preset, index) => (
                    <button
                      key={index}
                      onClick={() => applyPreset(index)}
                      className={`relative h-8 rounded-md border-2 transition-all ${
                        selectedPreset === index
                          ? 'border-primary ring-1 ring-primary'
                          : 'border-transparent hover:border-muted-foreground/30'
                      }`}
                      style={{ backgroundColor: preset.preview.bg }}
                      title={preset.name}
                    >
                      <span
                        className="absolute inset-0 flex items-center justify-center text-[10px] font-medium"
                        style={{ color: preset.preview.text }}
                      >
                        Aa
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-xs">Canvas Size</Label>
                <div className="grid grid-cols-1 gap-1">
                  {CANVAS_SIZES.map((s, index) => (
                    <Button
                      key={index}
                      variant={selectedSize === index ? 'default' : 'outline'}
                      className="w-full justify-start text-xs h-7"
                      onClick={() => setSelectedSize(index)}
                    >
                      {s.label} ({s.width}x{s.height})
                    </Button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-xs">Font Size: {fontSize}px</Label>
                <Slider
                  value={[fontSize]}
                  onValueChange={([v]) => setFontSize(v)}
                  min={20}
                  max={120}
                  step={1}
                />
              </div>

              <div className="space-y-2">
                <Label className="text-xs">Line Height: {lineHeight}</Label>
                <Slider
                  value={[lineHeight]}
                  onValueChange={([v]) => setLineHeight(v)}
                  min={1}
                  max={2.5}
                  step={0.1}
                />
              </div>

              <div className="space-y-2">
                <Label className="text-xs">Padding: {padding}px</Label>
                <Slider
                  value={[padding]}
                  onValueChange={([v]) => setPadding(v)}
                  min={20}
                  max={200}
                  step={10}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label className="text-xs">Text Color</Label>
                  <input
                    type="color"
                    value={textColor}
                    onChange={(e) => setTextColor(e.target.value)}
                    className="w-full h-8 rounded-md border cursor-pointer"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Background</Label>
                  <input
                    type="color"
                    value={bgColor}
                    onChange={(e) => setBgColor(e.target.value)}
                    className="w-full h-8 rounded-md border cursor-pointer"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-xs">Text Alignment</Label>
                <div className="flex gap-1">
                  {(['left', 'center', 'right'] as const).map((align) => (
                    <Button
                      key={align}
                      variant={textAlign === align ? 'default' : 'outline'}
                      className="flex-1 capitalize text-xs h-7"
                      onClick={() => setTextAlign(align)}
                    >
                      {align}
                    </Button>
                  ))}
                </div>
              </div>

              <div className="pt-3 border-t">
                <Button onClick={downloadAll} className="w-full" size="sm">
                  Download All ({pages.length})
                </Button>
              </div>
            </div>
          </div>
        </div>

        {/* Right Panel - Preview */}
        <div className="flex-1 min-h-0 bg-muted/30">
          <ScrollArea className="h-full">
            <div className="p-4 space-y-4">
              {pages.map((_, index) => (
                <Card key={index} className="overflow-hidden">
                  <div className="px-3 py-2 border-b bg-card flex items-center justify-between">
                    <span className="text-xs font-medium">Page {index + 1} of {pages.length}</span>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-6 text-xs"
                      onClick={() => downloadSingle(index)}
                    >
                      Download
                    </Button>
                  </div>
                  <div className="p-3 flex justify-center bg-muted/50">
                    <canvas
                      ref={(el) => {
                        if (el) canvasRefs.current.set(index, el)
                        else canvasRefs.current.delete(index)
                      }}
                      className="max-w-full h-auto shadow-md rounded"
                      style={{ maxHeight: '350px' }}
                    />
                  </div>
                </Card>
              ))}
            </div>
          </ScrollArea>
        </div>
      </div>
    </div>
  )
}

export default App
