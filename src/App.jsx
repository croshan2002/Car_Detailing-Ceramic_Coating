import { useEffect, useState } from 'react'
import Nav from './components/Nav'
import Studio from './components/Studio'
import Packages from './components/Packages'
import Visit from './components/Visit'
import Faq from './components/Faq'
import Footer from './components/Footer'
import { initSmoothScroll } from './lib/smooth'

const readTheme = () => (document.documentElement.dataset.theme === 'light' ? 'light' : 'dark')
const THEME_COLOUR = { light: '#eef0f3', dark: '#07080a' }

export default function App() {
  const [theme, setTheme] = useState('dark')
  const [mounted, setMounted] = useState(false)
  const [size, setSize] = useState('hatch')

  useEffect(() => {
    setTheme(readTheme())
    setMounted(true)
    return initSmoothScroll()
  }, [])

  const toggleTheme = () => {
    const next = readTheme() === 'dark' ? 'light' : 'dark'
    document.documentElement.dataset.theme = next
    try {
      localStorage.setItem('sheen-theme', next)
    } catch {
      /* private mode */
    }
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_COLOUR[next])
    setTheme(next)
  }

  return (
    <>
      <Nav onToggleTheme={toggleTheme} theme={mounted ? theme : null} />
      <main id="main">
        <Studio theme={theme} mounted={mounted} size={size} setSize={setSize} />
        <Packages size={size} setSize={setSize} />
        <Visit />
        <Faq />
      </main>
      <Footer />
    </>
  )
}
