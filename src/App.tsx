import { Outlet, type RouteObject } from 'react-router-dom'
import Layout from './components/Layout'
import HomePage from './pages/HomePage'
import FieldPage from './pages/FieldPage'
import QuizPage from './pages/QuizPage'
import ResultPage from './pages/ResultPage'
import MockPage from './pages/MockPage'
import HistoryPage from './pages/HistoryPage'
import TodayPage from './pages/TodayPage'
import NotFoundPage from './pages/NotFoundPage'
import { LearnIndexPage, TutorialPage } from './pages/LearnPage'

function Root() {
  return (
    <Layout>
      <Outlet />
    </Layout>
  )
}

// 解答中に画面を離れるときの確認（useBlocker）を使うため、データルーターで組む
export const routes: RouteObject[] = [
  {
    element: <Root />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'field/:field', element: <FieldPage /> },
      { path: 'quiz', element: <QuizPage /> },
      { path: 'result', element: <ResultPage /> },
      { path: 'today', element: <TodayPage /> },
      { path: 'mock', element: <MockPage /> },
      { path: 'history', element: <HistoryPage /> },
      { path: 'learn', element: <LearnIndexPage /> },
      { path: 'learn/:field/:category', element: <TutorialPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]
