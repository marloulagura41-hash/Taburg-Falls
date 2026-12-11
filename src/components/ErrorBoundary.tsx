import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, message: error.message || 'An unexpected error occurred.' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F6F5F0] text-[#151A14] flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-white border border-[#E2E0D8] p-8">
            <h2 className="font-display text-2xl font-medium mb-3">
              Unable to complete request
            </h2>
            <p className="text-sm text-[#565B54] mb-6 leading-relaxed">
              We encountered a synchronization issue while loading reservation data. Please refresh or try again.
            </p>
            <button
              type="button"
              onClick={() => this.setState({ hasError: false, message: '' })}
              className="px-5 py-2.5 bg-[#1F2A1F] text-[#F6F5F0] text-sm font-medium hover:bg-[#2B3A2B] transition-colors cursor-pointer"
            >
              Return to Tàberg Falls
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
